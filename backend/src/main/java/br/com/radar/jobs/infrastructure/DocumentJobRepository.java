package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.DocumentPath;
import br.com.radar.jobs.domain.DocumentRepository;
import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobIdentity;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.SearchProfile;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Lê e grava vagas nos mesmos itens que o app sincroniza. */
@Repository
class DocumentJobRepository implements JobRepository {

    /** Diferencia o aviso da busca automática do que o app cria quando a própria pessoa adiciona uma vaga. */
    private static final String AUTOMATIC_ALERT = DocumentPath.ALERTS + "m-";

    private final DocumentRepository documents;
    private final JobDocumentMapper mapper;
    private final JdbcClient jdbc;

    DocumentJobRepository(DocumentRepository documents, JobDocumentMapper mapper, JdbcClient jdbc) {
        this.documents = documents;
        this.mapper = mapper;
        this.jdbc = jdbc;
    }

    @Override
    public SearchProfile findProfile(UUID userId) {
        return documents.find(userId, DocumentPath.PROFILE).map(mapper::toProfile).orElseGet(SearchProfile::empty);
    }

    @Override
    public Set<String> findJobIds(UUID userId) {
        return new HashSet<>(jdbc.sql("select substr(path, 7) from document where user_id = :user and path like 'vagas/%'").param("user", userId).query(String.class).list());
    }

    @Override
    public List<JobIdentity> findJobIdentities(UUID userId) {
        return jdbc.sql("""
                select content ->> 'cargo' as cargo, content ->> 'empresa' as empresa
                from document where user_id = :user and path like 'vagas/%'""")
                .param("user", userId)
                .query((rs, row) -> new JobIdentity(rs.getString("cargo"), rs.getString("empresa"))).list();
    }

    @Override
    public void add(UUID userId, Job job, Instant foundAt) {
        documents.save(userId, new DocumentPath(DocumentPath.JOBS + job.id()), mapper.toJobDocument(job, foundAt));
    }

    @Override
    public void fillLogo(UUID userId, Job job) {
        if (job.logo().isBlank()) {
            return;
        }
        jdbc.sql("""
                update document
                   set content = jsonb_set(content, '{logo}', to_jsonb(:logo))
                 where user_id = :user and path = :path
                   and coalesce(content ->> 'logo', '') = ''""")
                .param("user", userId).param("path", DocumentPath.JOBS + job.id()).param("logo", job.logo()).update();
    }

    @Override
    public void addMatchAlert(UUID userId, Job job, Instant foundAt) {
        documents.save(userId, new DocumentPath(AUTOMATIC_ALERT + job.id()), mapper.toAlertDocument(job, foundAt));
    }

    @Override
    public int removeExpired(UUID userId, LocalDate today) {
        String expired = """
                select path from document
                where user_id = :user and path like 'vagas/%'
                  and coalesce(content ->> 'expira', '') <> '' and content ->> 'expira' < :today
                  and coalesce(content ->> 'status', 'nova') in ('nova', 'analisada')""";
        jdbc.sql("""
                delete from document alert
                where alert.user_id = :user and alert.path like :prefix
                  and exists (select 1 from document job
                              where job.user_id = alert.user_id
                                and job.path = 'vagas/' || (alert.content ->> 'vagaId')
                                and coalesce(job.content ->> 'expira', '') <> ''
                                and job.content ->> 'expira' < :today
                                and coalesce(job.content ->> 'status', 'nova') in ('nova', 'analisada'))""")
                .param("user", userId).param("prefix", AUTOMATIC_ALERT + "%").param("today", today.toString()).update();
        return jdbc.sql("delete from document where user_id = :user and path in (" + expired + ")")
                .param("user", userId).param("today", today.toString()).update();
    }

    @Override
    public List<Job> findUnreadMatches(UUID userId, Instant since) {
        return jdbc.sql("""
                select job.content::text from document alert
                join document job on job.user_id = alert.user_id and job.path = 'vagas/' || (alert.content ->> 'vagaId')
                where alert.user_id = :user and alert.path like :prefix
                  and alert.content ->> 'lido' = 'false' and alert.content ->> 'criado' > :since
                  and coalesce(job.content ->> 'status', '') <> 'arquivada'
                order by alert.path limit 200""")
                .param("user", userId).param("prefix", AUTOMATIC_ALERT + "%").param("since", since.toString())
                .query(String.class).list().stream().map(mapper::toJob).toList();
    }
}
