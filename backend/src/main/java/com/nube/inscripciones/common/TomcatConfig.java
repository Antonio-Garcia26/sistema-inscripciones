package com.nube.inscripciones.common;

import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TomcatConfig {

    /**
     * Tomcat rechaza por defecto las peticiones cuyo encabezado Accept-Language trae más de 10 idiomas.
     * Algunos navegadores (por ejemplo Edge con varios idiomas configurados) envían más, y la petición
     * falla con un error 500 sin encabezados CORS, que la pantalla muestra como falta de conexión.
     */
    @Bean
    WebServerFactoryCustomizer<TomcatServletWebServerFactory> limiteDeIdiomas() {
        return factory -> factory.addConnectorCustomizers(connector -> connector.setMaxLocaleCount(100));
    }
}
