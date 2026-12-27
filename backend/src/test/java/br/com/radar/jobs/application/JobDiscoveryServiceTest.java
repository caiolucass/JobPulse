package br.com.radar.jobs.application;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoards;
import br.com.radar.jobs.domain.JobIdentity;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.SearchProfile;
import br.com.radar.jobs.infrastructure.JobsConfig;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

/** Usuário comum não pode voltar de mãos vazias só porque o perfil está enxuto. */
class JobDiscoveryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-24T15:00:00Z");
    private static final LocalDate RECENT = LocalDate.of(2026, 12, 23);

    private final List<Job> added = new ArrayList<>();
    private final List<String> terms = new ArrayList<>();

    @Test
    void onlyTargetRoleStillFindsJobs() throws Exception {
        // Só "Desenvolvedor Java" preenchido: sem currículo e sem tecnologias salvas.
        var result = discover(SearchProfile.of("Desenvolvedor Java", "", "", 3));
        assertThat(result.newJobs()).isEqualTo(2);
        assertThat(added).extracting(Job::title)
                .containsExactly("Desenvolvedor Java Pleno", "Senior Java Engineer");
    }

    @Test
    void genericRoleSearchesDescriptionBoardsByProfileTechnologies() throws Exception {
        var result = discover(SearchProfile.of("Desenvolvedor Backend", "Java, Spring", "", 3));
        assertThat(terms).contains("Desenvolvedor Backend\nJava, Spring");
        assertThat(result.newJobs()).isEqualTo(2);
    }

    @Test
    void alertMinimumDoesNotBlockEntry() throws Exception {
        // Uma tecnologia em comum no cargo entra na lista; o mínimo de 3 é só do aviso.
        var result = discover(SearchProfile.of("Desenvolvedor Java", "Java", "", 3));
        assertThat(result.newJobs()).isEqualTo(2);
    }

    @Test
    void genericProfileWithoutAnyTechnologyStillFindsByRole() throws Exception {
        // Só "Desenvolvedor Backend": sem tecnologias e sem currículo. A Gupy (busca por
        // cargo) entra pelo cargo/área; outra área e outra linguagem ficam de fora.
        JobBoard gupy = new JobBoard() {
            @Override
            public List<Job> search(String term) {
                terms.add(term);
                return List.of(
                        job("https://a.gupy.io/1", "Desenvolvedor Backend Pleno", ""),
                        job("https://a.gupy.io/2", "Backend Developer", ""),
                        job("https://a.gupy.io/3", "Desenvolvedor de Software", ""),
                        job("https://a.gupy.io/4", "Desenvolvedor Frontend Pleno", ""),
                        job("https://a.gupy.io/5", "Desenvolvedor Backend Python", ""),
                        job("https://a.gupy.io/6", "Analista de Dados", ""));
            }
        };
        // Fonte de descrição sem tecnologia é pulada: nem chama, nem conta como busca.
        JobBoard skipped = new JobBoard() {
            @Override
            public List<Job> search(String term) {
                terms.add("nao-devia-buscar:" + term);
                return List.of(job("https://himalayas.app/jobs/9", "Backend Developer", ""));
            }

            @Override
            public boolean searchesDescriptions() {
                return true;
            }

            @Override
            public boolean willSearch(String term) {
                return false;
            }
        };
        var profile = SearchProfile.of("Desenvolvedor Backend", "", "", 3);
        var service = new JobDiscoveryService(repository(profile),
                new JobBoards(List.of(gupy, skipped)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(added).extracting(Job::title).containsExactly(
                "Desenvolvedor Backend Pleno", "Backend Developer", "Desenvolvedor de Software");
        assertThat(result.newJobs()).isEqualTo(3);
        assertThat(result.searches()).as("só a busca que aconteceu conta no funil").isEqualTo(1);
        assertThat(result.failedSearches()).isZero();
        assertThat(terms).containsExactly("Desenvolvedor Backend");
    }

    @Test
    void duplicateAcrossSourcesCountsAsAlreadyKnown() throws Exception {
        JobBoard first = boardWith(List.of(job("https://a.gupy.io/1", "Desenvolvedor Java Pleno", "Java")));
        JobBoard second = boardWith(List.of(job("https://a.gupy.io/1", "Desenvolvedor Java Pleno", "Java")));
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var service = new JobDiscoveryService(repository(profile), new JobBoards(List.of(first, second)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isEqualTo(1);
        assertThat(result.found()).isEqualTo(2);
        assertThat(result.alreadyKnown()).as("duplicada entre fontes conta como já estava").isEqualTo(1);
    }

    @Test
    void sameJobFromHimalayasAndLeverAppearsOnce() throws Exception {
        // Caso real de 25/12: a CI&T veio via Himalayas e via Lever, links diferentes.
        JobBoard himalayas = boardWith(List.of(new Job("https://himalayas.app/jobs/ci-t-1",
                "[Job - 33125] Software Architect, Brazil", "CI&T", "Brazil", RECENT, "Java", "")));
        JobBoard lever = boardWith(List.of(new Job("https://jobs.lever.co/ciandt/1",
                "Software Architect, Brazil", "CI&T", "Remote - Brazil", RECENT, "Java", "")));
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var service = new JobDiscoveryService(repository(profile), new JobBoards(List.of(himalayas, lever)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isEqualTo(1);
        assertThat(result.found()).isEqualTo(2);
        assertThat(result.alreadyKnown()).as("duplicada entre fontes conta como já estava").isEqualTo(1);
        assertThat(added).hasSize(1);
    }

    @Test
    void differentJobsFromSameCompanyStaySeparate() throws Exception {
        JobBoard first = boardWith(List.of(
                new Job("https://himalayas.app/jobs/1", "Software Architect, Brazil", "CI&T", "Brazil", RECENT, "Java", ""),
                new Job("https://himalayas.app/jobs/2", "Desenvolvedor Java Pleno", "CI&T", "Remoto", RECENT, "Java", "")));
        JobBoard second = boardWith(List.of(
                new Job("https://jobs.lever.co/ciandt/2", "Software Architect, USA", "CI&T", "USA", RECENT, "Java", ""),
                new Job("https://jobs.lever.co/ciandt/3", "Desenvolvedor Java Sênior", "CI&T", "Remoto", RECENT, "Java", "")));
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var service = new JobDiscoveryService(repository(profile), new JobBoards(List.of(first, second)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isEqualTo(4);
        assertThat(added).extracting(Job::title).containsExactly(
                "Software Architect, Brazil", "Desenvolvedor Java Pleno",
                "Software Architect, USA", "Desenvolvedor Java Sênior");
    }

    @Test
    void jobAlreadyStoredFromAnotherSourceDoesNotComeBack() throws Exception {
        JobBoard lever = boardWith(List.of(new Job("https://jobs.lever.co/ciandt/1",
                "Software Architect, Brazil", "CI&T", "Remote - Brazil", RECENT, "Java", "")));
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var repository = new JobRepository() {
            @Override
            public SearchProfile findProfile(UUID userId) {
                return profile;
            }

            @Override
            public Set<String> findJobIds(UUID userId) {
                return Set.of();
            }

            @Override
            public List<JobIdentity> findJobIdentities(UUID userId) {
                return List.of(new JobIdentity("[Job - 33125] Software Architect, Brazil", "CI&T"));
            }

            @Override
            public void add(UUID userId, Job job, Instant foundAt) {
                added.add(job);
            }

            @Override
            public void addMatchAlert(UUID userId, Job job, Instant foundAt) {}

            @Override
            public int removeExpired(UUID userId, LocalDate today) {
                return 0;
            }

            @Override
            public List<Job> findUnreadMatches(UUID userId, Instant since) {
                return List.of();
            }
        };
        var service = new JobDiscoveryService(repository, new JobBoards(List.of(lever)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isZero();
        assertThat(result.alreadyKnown()).isEqualTo(1);
        assertThat(added).isEmpty();
    }

    @Test
    void identicalOpeningsFromSameSourceStaySeparate() throws Exception {
        JobBoard board = boardWith(List.of(
                new Job("https://jobs.lever.co/ciandt/1", "Desenvolvedor Java Pleno", "CI&T", "Remoto", RECENT, "Java", ""),
                new Job("https://jobs.lever.co/ciandt/2", "Desenvolvedor Java Pleno", "CI&T", "Remoto", RECENT, "Java", "")));
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var service = new JobDiscoveryService(repository(profile), new JobBoards(List.of(board)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isEqualTo(2);
    }

    @Test
    void capCountsWhatWasLeftForNextSearch() throws Exception {
        var many = new ArrayList<Job>();
        for (int i = 1; i <= 65; i++) {
            many.add(job("https://a.gupy.io/" + i, "Desenvolvedor Java Pleno", "Java"));
        }
        var profile = SearchProfile.of("Desenvolvedor Java", "Java", "", 1);
        var service = new JobDiscoveryService(repository(profile), new JobBoards(List.of(boardWith(many))),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        var result = service.discover(UUID.randomUUID(), NOW);
        assertThat(result.newJobs()).isEqualTo(60);
        assertThat(result.found()).isEqualTo(65);
        assertThat(result.capped()).as("teto honesto: 5 ficaram para a próxima busca").isEqualTo(5);
    }

    private JobBoard boardWith(List<Job> jobs) {
        return new JobBoard() {
            @Override
            public List<Job> search(String term) {
                return jobs;
            }
        };
    }

    private JobDiscoveryService.Discovery discover(SearchProfile profile) throws Exception {
        JobBoard byTitle = board(false);
        JobBoard byDescription = board(true);
        var service = new JobDiscoveryService(repository(profile),
                new JobBoards(List.of(byTitle, byDescription)),
                new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build())));
        return service.discover(UUID.randomUUID(), NOW);
    }

    private JobBoard board(boolean searchesDescriptions) {
        return new JobBoard() {
            @Override
            public List<Job> search(String term) {
                terms.add(term);
                return searchesDescriptions
                        ? List.of(
                                job("https://himalayas.app/jobs/2", "Senior Java Engineer", "Java"),
                                job("https://himalayas.app/jobs/3", "Support Engineer", "Some Java"))
                        : List.of(job("https://a.gupy.io/1", "Desenvolvedor Java Pleno", "Java e Spring"));
            }

            @Override
            public boolean searchesDescriptions() {
                return searchesDescriptions;
            }
        };
    }

    private JobRepository repository(SearchProfile profile) {
        return new JobRepository() {
            @Override
            public SearchProfile findProfile(UUID userId) {
                return profile;
            }

            @Override
            public Set<String> findJobIds(UUID userId) {
                return Set.of();
            }

            @Override
            public void add(UUID userId, Job job, Instant foundAt) {
                added.add(job);
            }

            @Override
            public void addMatchAlert(UUID userId, Job job, Instant foundAt) {}

            @Override
            public int removeExpired(UUID userId, LocalDate today) {
                return 0;
            }

            @Override
            public List<Job> findUnreadMatches(UUID userId, Instant since) {
                return List.of();
            }
        };
    }

    private static Job job(String url, String title, String description) {
        return new Job(url, title, "Acme", "Remoto", RECENT, description, "");
    }
}
