package com.nube.inscripciones.auth;

import com.nube.inscripciones.auth.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Seguridad del sistema (Equipo 1, ajustada en la integracion final).
 *
 * - El login y el health check son publicos.
 * - Pagos de ventanilla/conciliacion quedan para FINANZAS o ADMIN.
 * - El portal del alumno queda para ALUMNO.
 * - Coordinacion/reportes quedan para COORDINADOR, FINANZAS o ADMIN.
 * - El resto de endpoints exige un JWT valido.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health", "/api/auth/login", "/api/auth/captcha", "/api/auth/demo-slots", "/error").permitAll()

                // Pagos: ventanilla y conciliacion para finanzas; el resto exige sesion.
                .requestMatchers("/api/pagos/resumen", "/api/pagos/conciliacion/**",
                                 "/api/pagos/adeudos/**", "/api/pagos/finanzas/**")
                    .hasAnyRole("FINANZAS", "ADMIN")
                .requestMatchers("/api/pagos/**").authenticated()

                // Gestión de alumnos para coordinadores y administradores
                .requestMatchers("/api/alumnos/gestion/**").hasAnyRole("COORDINADOR", "ADMIN")

                // Portal del alumno.
                .requestMatchers("/api/alumnos/**").hasRole("ALUMNO")

                // Solicitudes: la bandeja de coordinacion solo para coordinacion.
                .requestMatchers("/api/solicitudes/coordinacion/**").hasAnyRole("COORDINADOR", "ADMIN")
                .requestMatchers("/api/solicitudes/**").authenticated()

                // Notificaciones: administracion para coordinacion/admin.
                .requestMatchers("/api/notificaciones/admin/**").hasAnyRole("COORDINADOR", "ADMIN")
                .requestMatchers("/api/notificaciones/**").authenticated()

                // Reportes y coordinacion.
                .requestMatchers("/api/reportes/**").hasAnyRole("COORDINADOR", "FINANZAS", "ADMIN")

                // Academico: consulta autenticada; cambios de citas para coordinacion/admin.
                .requestMatchers(HttpMethod.POST, "/api/academico/citas/asignar").hasAnyRole("COORDINADOR", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/academico/citas/*/reprogramar").hasAnyRole("COORDINADOR", "ADMIN")
                .requestMatchers("/api/academico/**").authenticated()

                // Reinscripcion y cualquier otro recurso exigen sesion.
                .requestMatchers("/api/reinscripcion/**").authenticated()
                .anyRequest().authenticated()
            )
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write(
                        "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"No autenticado\"}"
                    );
                })
                .accessDeniedHandler((request, response, accessDeniedException) -> {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write(
                        "{\"status\":403,\"error\":\"Forbidden\",\"message\":\"Sin permisos para acceder a este recurso\"}"
                    );
                })
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
