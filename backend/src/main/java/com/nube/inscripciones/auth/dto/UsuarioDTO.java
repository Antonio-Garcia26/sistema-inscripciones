package com.nube.inscripciones.auth.dto;

public class UsuarioDTO {

    private String username;
    private String rol;
    private String nombre;
    private String numeroControl;

    public UsuarioDTO(String username, String rol, String nombre, String numeroControl) {
        this.username = username;
        this.rol = rol;
        this.nombre = nombre;
        this.numeroControl = numeroControl;
    }

    public String getUsername() { return username; }
    public String getRol() { return rol; }
    public String getNombre() { return nombre; }
    public String getNumeroControl() { return numeroControl; }
}