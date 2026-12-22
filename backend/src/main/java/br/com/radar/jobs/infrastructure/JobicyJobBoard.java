package br.com.radar.jobs.infrastructure;

import static br.com.radar.jobs.infrastructure.JobFields.date;
import static br.com.radar.jobs.infrastructure.JobFields.join;
import static br.com.radar.jobs.infrastructure.JobFields.plainText;
import static br.com.radar.jobs.infrastructure.JobFields.text;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.http.JsonHttpClient;
import br.com.radar.shared.http.McpClient;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.JsonNode;

/**
 * Vagas remotas do Jobicy abertas a quem mora no Brasil, pelo servidor MCP oficial, sem login.
 * O Jobicy pede crédito e o link original: a vaga guarda os dois.
 */
@Component
public class JobicyJobBoard implements JobBoard {

    private static final String JOBS = "https://jobicy.com/jobs/";
    private static final String LOGOS = "https://jobicy.com/data/";
    private static final int MAX_RESULTS = 50;

    private final McpClient mcp;
    private final URI server;

    JobicyJobBoard(McpClient mcp, @Value("${radar.jobs.jobicy-mcp-url}") URI server) {
        this.mcp = mcp;
        this.server = server;
    }

    /** Aceita mais de um termo, separados por vírgula: basta a vaga citar um. */
    @Override
    public List<Job> search(String terms) {
        JsonNode found = mcp.read(server, "get_jobs", Map.of("tag", terms, "geo", "brazil", "count", MAX_RESULTS))
                .map(content -> content.path("jobs"))
                .filter(JsonNode::isArray)
                .orElseThrow(() -> new JobBoardUnavailableException("Jobicy", JsonHttpClient.NO_RESPONSE));
        List<Job> jobs = new ArrayList<>();
        found.forEach(node -> toJob(node).ifPresent(jobs::add));
        return jobs;
    }

    static Optional<Job> toJob(JsonNode node) {
        String url = text(node, "url", 2000);
        if (!url.startsWith(JOBS) || !Job.isSafeUrl(url)) {
            return Optional.empty();
        }
        String title = HtmlUtils.htmlUnescape(text(node, "jobTitle", 300));
        String company = HtmlUtils.htmlUnescape(text(node, "companyName", 200));
        String region = text(node, "jobGeo", 150).replaceAll("\\s+", " ").replace("Anywhere", "qualquer país").replace("Brazil", "Brasil");
        String logo = text(node, "companyLogo", 500);
        return Optional.of(new Job(url, title, company, join(" · ", "Remoto", region), date(text(node, "pubDate", 40)), plainText(node, "jobDescription"), logo.startsWith(LOGOS) ? logo : ""));
    }
}
