package br.com.radar.notification.domain;

import br.com.radar.jobs.domain.Job;
import java.util.List;

public record MatchedJob(Job job, List<String> commonTechnologies) {}
