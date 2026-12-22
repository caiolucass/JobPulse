package br.com.radar.shared.security;

public interface Encryptor {

    /** O contexto entra na conta: um texto cifrado não vale se for movido para outro lugar. */
    byte[] encrypt(byte[] plain, String context);

    byte[] decrypt(byte[] encrypted, String context);
}
