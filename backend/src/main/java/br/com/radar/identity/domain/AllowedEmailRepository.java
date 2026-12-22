package br.com.radar.identity.domain;

import java.util.List;

public interface AllowedEmailRepository {

    boolean contains(String email);

    List<AllowedEmail> findAll();

    /** Falso quando já estava na lista. */
    boolean add(String email, String addedBy);

    /** Falso quando não estava na lista. */
    boolean remove(String email);
}
