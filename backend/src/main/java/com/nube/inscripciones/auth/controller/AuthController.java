package com.nube.inscripciones.auth.controller;

import com.nube.inscripciones.auth.dto.LoginRequest;
import com.nube.inscripciones.auth.dto.LoginResponse;
import com.nube.inscripciones.auth.dto.UsuarioDTO;
import com.nube.inscripciones.auth.entity.Usuario;
import com.nube.inscripciones.auth.repository.UsuarioRepository;
import com.nube.inscripciones.auth.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtService jwtService,
                          UsuarioRepository usuarioRepository) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        // Normalizar según el spec
        String username = request.getUsuario().trim().toLowerCase();

        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, request.getPassword())
            );

            // Con la autenticación exitosa, cargamos el usuario para armar la respuesta
            Usuario usuario = usuarioRepository.findByUsername(username).orElseThrow();

            // Resolver el nombre: nombre_completo en usuarios, o join con alumnos si es null
            String nombre = usuarioRepository.resolverNombre(username).orElse(username);

            String token = jwtService.generarToken(
                    usuario.getUsername(),
                    usuario.getRol(),
                    usuario.getNumeroControl(),
                    nombre
            );

            UsuarioDTO usuarioDTO = new UsuarioDTO(
                    usuario.getUsername(),
                    usuario.getRol(),       // sin prefijo ROLE_, según el spec
                    nombre,
                    usuario.getNumeroControl()
            );

            return ResponseEntity.ok(new LoginResponse(token, usuarioDTO));

        } catch (BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "status", 401,
                            "error", "Unauthorized",
                            "message", "Credenciales inválidas"
                    ));
        } catch (Exception e) {
            // Cuenta inactiva u otro error también devuelven 401
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "status", 401,
                            "error", "Unauthorized",
                            "message", "Credenciales inválidas"
                    ));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioDTO> me(@AuthenticationPrincipal UserDetails userDetails) {
        String username = userDetails.getUsername();
        Usuario usuario = usuarioRepository.findByUsername(username).orElseThrow();
        String nombre = usuarioRepository.resolverNombre(username).orElse(username);

        return ResponseEntity.ok(new UsuarioDTO(
                usuario.getUsername(),
                usuario.getRol(),
                nombre,
                usuario.getNumeroControl()
        ));
    }
}