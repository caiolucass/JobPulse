package br.com.radar.jobs.application;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.jobs.domain.JobBoards;
import br.com.radar.jobs.domain.JobIdentity;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.MatchResult;
import br.com.radar.jobs.domain.SearchProfile;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Procura vagas pelos cargos do perfil e guarda as novas que têm a ver com a pessoa. */
@Service
public class JobDiscoveryService {

    /** Funil da busca: a tela conta por que não entrou vaga nova, sem culpar a pessoa. */
    /** capped: encontradas que ficaram de fora só pelo teto de novas por portal. */
    public record Discovery(int newJobs, int searches, int failedSearches, int found, int alreadyKnown,
            int tooOld, int outsideProfile, int removedExpired, int capped) {

        private Discovery plus(Discovery other) {
            return new Discovery(newJobs + other.newJobs, searches + other.searches,
                    failedSearches + other.failedSearches, found + other.found,
                    alreadyKnown + other.alreadyKnown, tooOld + other.tooOld,
                    outsideProfile + other.outsideProfile, removedExpired + other.removedExpired,
                    capped + other.capped);
        }
    }

    private static final class Funnel {
        private int newJobs;
        private int found;
        private int alreadyKnown;
        private int tooOld;
        private int outsideProfile;
        private int capped;
    }

    private static final Logger log = LoggerFactory.getLogger(JobDiscoveryService.class);
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final int MAX_NEW_JOBS = 60;
    private static final int MAX_AGE_DAYS = 14;

    private final JobRepository jobs;
    private final JobBoards boards;
    private final JobMatcher matcher;

    public JobDiscoveryService(JobRepository jobs, JobBoards boards, JobMatcher matcher) {
        this.jobs = jobs;
        this.boards = boards;
        this.matcher = matcher;
    }

    public Discovery discover(UUID userId, Instant now) {
        SearchProfile profile = jobs.findProfile(userId);
        int removedExpired = jobs.removeExpired(userId, LocalDate.ofInstant(now, ZONE));
        // Cópia mutável: a busca marca o que acabou de entrar para não repetir entre fontes,
        // e o conjunto vindo do repositório pode ser imutável.
        Set<String> knownIds = new HashSet<>(jobs.findJobIds(userId));
        Set<String> seenUrls = new HashSet<>();
        // A mesma vaga em fontes diferentes tem link diferente (CI&T via Himalayas e
        // via Lever): empresa e cargo normalizados reconhecem a duplicada. Vaga já
        // guardada entra sem fonte (vale para qualquer uma); nesta rodada, só junta
        // entre fontes diferentes, para aberturas iguais da mesma fonte não sumirem.
        List<SeenIdentity> seenIdentities = new ArrayList<>();
        jobs.findJobIdentities(userId).forEach(identity -> seenIdentities.add(new SeenIdentity(identity, null)));
        Discovery total = new Discovery(0, 0, 0, 0, 0, 0, 0, removedExpired, 0);
        for (JobBoard board : boards.all()) {
            total = total.plus(discoverIn(board, userId, profile, knownIds, seenUrls, seenIdentities, now));
        }
        return total;
    }

    /** O limite é por portal, para um não tomar o lugar do outro. */
    private record SeenIdentity(JobIdentity identity, JobBoard board) {}

    private Discovery discoverIn(JobBoard board, UUID userId, SearchProfile profile, Set<String> knownIds,
            Set<String> seenUrls, List<SeenIdentity> seenIdentities, Instant now) {
        Funnel funnel = new Funnel();
        int searches = 0;
        int failedSearches = 0;
        for (String title : profile.targetTitles()) {
            // Portal que busca na descrição recebe também as tecnologias do perfil, depois
            // da quebra de linha: cargo genérico ("Desenvolvedor Backend") não cita
            // tecnologia nenhuma e, sem isso, essas fontes nem eram consultadas. A quebra
            // separa o que é do cargo do que é do perfil, para a prioridade ser a da pessoa.
            String term = board.searchesDescriptions() ? title + "\n" + profile.technologies() : title;
            // Fonte pulada não é busca: não chama e não conta no funil.
            if (!board.willSearch(term)) {
                continue;
            }
            searches++;
            try {
                addRelevant(userId, board, term, profile, knownIds, seenUrls, seenIdentities, funnel, now);
            } catch (JobBoardUnavailableException e) {
                log.warn("Busca falhou: {}", e.getMessage());
                failedSearches++;
            }
        }
        return new Discovery(funnel.newJobs, searches, failedSearches, funnel.found,
                funnel.alreadyKnown, funnel.tooOld, funnel.outsideProfile, 0, funnel.capped);
    }

    private void addRelevant(UUID userId, JobBoard board, String term, SearchProfile profile, Set<String> knownIds,
            Set<String> seenUrls, List<SeenIdentity> seenIdentities, Funnel funnel, Instant now) {
        LocalDate today = LocalDate.ofInstant(now, ZONE);
        LocalDate oldest = today.minusDays(MAX_AGE_DAYS);
        for (Job job : board.search(term)) {
            // Duplicada entre fontes/cargos conta como já estava, não some do funil.
            if (!seenUrls.add(job.url())) {
                funnel.found++;
                funnel.alreadyKnown++;
                continue;
            }
            funnel.found++;
            if (job.isExpiredOn(today) || !job.isPublishedSince(oldest)) {
                funnel.tooOld++;
            } else if (knownIds.contains(job.id())) {
                jobs.fillLogo(userId, job);
                seenIdentities.add(new SeenIdentity(new JobIdentity(job.title(), job.company()), board));
                funnel.alreadyKnown++;
            } else if (isDuplicateFromAnotherSource(job, board, seenIdentities)) {
                funnel.alreadyKnown++;
            } else if (funnel.newJobs >= MAX_NEW_JOBS) {
                // Teto atingido: conta o que ficou para depois, sem fingir que a busca acabou.
                funnel.capped++;
            } else if (addIfRelevant(userId, job, profile, board.searchesDescriptions(), now)) {
                knownIds.add(job.id());
                seenIdentities.add(new SeenIdentity(new JobIdentity(job.title(), job.company()), board));
                funnel.newJobs++;
            } else {
                funnel.outsideProfile++;
            }
        }
    }

    private boolean isDuplicateFromAnotherSource(Job job, JobBoard board, List<SeenIdentity> seenIdentities) {
        JobIdentity identity = new JobIdentity(job.title(), job.company());
        return seenIdentities.stream()
                .anyMatch(seen -> seen.board() != board && seen.identity().isSameAs(identity));
    }

    private boolean addIfRelevant(UUID userId, Job job, SearchProfile profile, boolean needsMatch, Instant now) {
        MatchResult result = matcher.match(job, profile);
        if (!(needsMatch ? result.isStrongEnough() : result.isRelevant())) {
            return false;
        }
        jobs.add(userId, job, now);
        if (result.isMatch()) {
            jobs.addMatchAlert(userId, job, now);
        }
        return true;
    }
}
