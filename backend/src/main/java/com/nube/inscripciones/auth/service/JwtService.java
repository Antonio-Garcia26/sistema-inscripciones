package com.nube.inscripciones.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationMinutes;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-minutes:480}") long expirationMinutes) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMinutes = expirationMinutes;
    }

    public String generarToken(String username, String rol, String numeroControl, String nombre) {
        Date ahora = new Date();
        Date expira = new Date(ahora.getTime() + expirationMinutes * 60 * 1000);

        return Jwts.builder()
                .subject(username)
                .claims(Map.of(
                        "rol", rol,
                        "numeroControl", numeroControl != null ? numeroControl : "",
                        "nombre", nombre != null ? nombre : ""
                ))
                .issuedAt(ahora)
                .expiration(expira)
                .signWith(secretKey)
                .compact();
    }

    public Claims parsearToken(String token) {
        // Lanza excepción si el token es inválido o expiró
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extraerUsername(String token) {
        return parsearToken(token).getSubject();
    }

    public boolean esValido(String token) {
        try {
            parsearToken(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}