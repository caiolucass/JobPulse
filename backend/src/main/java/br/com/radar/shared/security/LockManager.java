package br.com.radar.shared.security;

import java.time.Duration;

/** Impede que duas instâncias façam o mesmo trabalho ao mesmo tempo. */
public interface LockManager {

    boolean acquire(String name, Duration duration);

    void release(String name);
}
