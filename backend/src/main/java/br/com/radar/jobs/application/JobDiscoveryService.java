package br.com.radar.jobs.application;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.jobs.domain.JobBoards;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.MatchResult;
import br.com.radar.jobs.domain.SearchProfile;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Procura vagas pelos cargos do perfil e guarda as novas que têm a ver com a pessoa. */
@Service
public class JobDiscoveryService {

    public record Discovery(int newJobs, int searches, int failedSearches) {

        private Discovery plus(Discovery other) {
            return new Discovery(newJobs + other.newJobs, searches + other.searches, failedSearches + other.failedSearches);
        }
    }

    private static final Logger log = LoggerFactory.getLogger(JobDiscoveryService.class);
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final int MAX_NEW_JOBS = 60;
    private static final int MAX_AGE_DAYS = 14;

    private final JobRepository jobs;
    private final JobBoards boards;
    private final JobMatcher matcher;

    JobDiscoveryService(JobRepository jobs, JobBoards boards, JobMatcher matcher) {
        this.jobs = jobs;
        this.boards = boards;
        this.matcher = matcher;
    }

    public Discovery discover(UUID userId, Instant now) {
        SearchProfile profile = jobs.findProfile(userId);
        Set<String> knownIds = jobs.findJobIds(userId);
        Discovery total = new Discovery(0, 0, 0);
        for (JobBoard board : boards.all()) {
            total = total.plus(discoverIn(board, userId, profile, knownIds, now));
        }
        return total;
    }

    /** O limite é por portal, para um não tomar o lugar do outro. */
    private Discovery discoverIn(JobBoard board, UUID userId, SearchProfile profile, Set<String> knownIds, Instant now) {
        int newJobs = 0;
        int failedSearches = 0;
        for (String title : profile.targetTitles()) {
            try {
                newJobs += addRelevant(userId, board, title, profile, knownIds, MAX_NEW_JOBS - newJobs, now);
            } catch (JobBoardUnavailableException e) {
                log.warn("Busca falhou: {}", e.getMessage());
                failedSearches++;
            }
        }
        return new Discovery(newJobs, profile.targetTitles().size(), failedSearches);
    }

    private int addRelevant(UUID userId, JobBoard board, String title, SearchProfile profile, Set<String> knownIds, int limit, Instant now) {
        LocalDate oldest = LocalDate.ofInstant(now, ZONE).minusDays(MAX_AGE_DAYS);
        int added = 0;
        for (Job job : board.search(title)) {
            if (added == limit) {
                break;
            }
            if (job.isPublishedSince(oldest) && !knownIds.contains(job.id()) && addIfRelevant(userId, job, profile, board.searchesDescriptions(), now)) {
                knownIds.add(job.id());
                added++;
            }
        }
        return added;
    }

    private boolean addIfRelevant(UUID userId, Job job, SearchProfile profile, boolean needsMatch, Instant now) {
        MatchResult result = matcher.match(job, profile);
        if (!(needsMatch ? result.isMatch() : result.isRelevant())) {
            return false;
        }
        jobs.add(userId, job, now);
        if (result.isMatch()) {
            jobs.addMatchAlert(userId, job, now);
        }
        return true;
    }
}
