package com.nestly.publicacion.aviso;

import com.nestly.publicacion.aviso.AvisosVencimiento.Resultado;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Solo administradores (ver SeguridadConfig): lanza la revisión de avisos sin esperar a la hora programada. */
@RestController
@RequestMapping("/api/admin/avisos-vencimiento")
public class AvisosController {

    private final AvisosVencimiento avisos;

    public AvisosController(AvisosVencimiento avisos) {
        this.avisos = avisos;
    }

    @PostMapping
    public Resultado enviarAhora() {
        return avisos.enviarPendientes();
    }
}
