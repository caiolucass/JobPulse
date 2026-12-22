package br.com.radar.jobs.domain;

public class JobBoardUnavailableException extends RuntimeException {

    public JobBoardUnavailableException(String board, int status) {
        super(board + " respondeu " + status);
    }
}
