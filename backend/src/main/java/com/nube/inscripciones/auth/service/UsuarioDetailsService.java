package com.nube.inscripciones.auth.service;

import com.nube.inscripciones.auth.entity.Usuario;
import com.nube.inscripciones.auth.repository.UsuarioRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UsuarioDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioDetailsService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // El spec pide normalizar con trim().toLowerCase() antes de buscar
        String usernameLimpio = username.trim().toLowerCase();

        Usuario usuario = usuarioRepository.findByUsername(usernameLimpio)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado: " + usernameLimpio));

        if (!usuario.getActivo()) {
            throw new UsernameNotFoundException("Cuenta inactiva: " + usernameLimpio);
        }

        // Spring Security requiere el prefijo ROLE_ para funcionar con hasRole()
        SimpleGrantedAuthority authority = new SimpleGrantedAuthority("ROLE_" + usuario.getRol());

        return User.builder()
                .username(usuario.getUsername())
                .password(usuario.getPasswordHash())
                .authorities(List.of(authority))
                .build();
    }
}