package com.nestly.publicacion.aviso;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.nestly.comun.NestlyProperties;
import com.nestly.correo.EnviadorCorreos;
import com.nestly.correo.EnviadorCorreos.CorreoNoEnviadoException;
import com.nestly.publicacion.Publicacion;
import com.nestly.publicacion.PublicacionRepository;
import com.nestly.usuario.Usuario;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Avisa por correo a los dueños de publicaciones que vencen en los próximos días.
 * Un solo correo por persona, y cada vencimiento se avisa una sola vez.
 */
@Service
public class AvisosVencimiento {

    private static final Logger log = LoggerFactory.getLogger(AvisosVencimiento.class);

    private final PublicacionRepository publicaciones;
    private final EnviadorCorreos enviador;
    private final NestlyProperties props;

    public AvisosVencimiento(PublicacionRepository publicaciones, EnviadorCorreos enviador, NestlyProperties props) {
        this.publicaciones = publicaciones;
        this.enviador = enviador;
        this.props = props;
    }

    public record Resultado(int correosEnviados, int publicacionesAvisadas, int correosFallidos) {
    }

    /**
     * La revisión programada y la del arranque viven en otra clase a propósito: si este servicio
     * se llamara a sí mismo, Spring no abriría la transacción y las marcas de "avisado" no se
     * guardarían (el mismo correo saldría todos los días).
     */
    @Component
    static class Programador {

        private final AvisosVencimiento avisos;
        private final NestlyProperties props;

        Programador(AvisosVencimiento avisos, NestlyProperties props) {
            this.avisos = avisos;
            this.props = props;
        }

        /** Revisión diaria (por defecto a las 9:00 a. m. de Colombia). */
        @Scheduled(cron = "${nestly.avisos.cron}", zone = "${nestly.avisos.zona}")
        void revisionProgramada() {
            avisos.enviarPendientes();
        }

        @EventListener(ApplicationReadyEvent.class)
        void alIniciar() {
            if (props.avisos() != null && props.avisos().alIniciar()) {
                avisos.enviarPendientes();
            }
        }
    }

    @Transactional
    public Resultado enviarPendientes() {
        Instant ahora = Instant.now();
        Instant limite = ahora.plus(props.publicaciones().avisoDias(), ChronoUnit.DAYS);
        List<Publicacion> pendientes = publicaciones.pendientesDeAviso(ahora, limite);

        // Agrupadas por dueño, para enviar un solo correo por persona
        Map<Usuario, List<Publicacion>> porDueno = new LinkedHashMap<>();
        pendientes.forEach(p -> porDueno.computeIfAbsent(p.getPropietario(), u -> new ArrayList<>()).add(p));

        int enviados = 0;
        int avisadas = 0;
        int fallidos = 0;
        for (var entrada : porDueno.entrySet()) {
            try {
                enviador.enviar(PlantillaAvisoVencimiento.crear(entrada.getKey(), entrada.getValue(),
                        props.correo().urlWeb()));
                // Solo se marcan si el correo salió; si falló, se reintenta en la próxima revisión
                entrada.getValue().forEach(Publicacion::marcarAvisoVencimiento);
                enviados++;
                avisadas += entrada.getValue().size();
            } catch (CorreoNoEnviadoException e) {
                fallidos++;
                log.warn("No se pudo avisar a {}: {}", entrada.getKey().getEmail(), e.getMessage());
            }
        }
        if (!pendientes.isEmpty()) {
            log.info("Avisos de vencimiento: {} correos enviados ({} publicaciones), {} fallidos",
                    enviados, avisadas, fallidos);
        }
        return new Resultado(enviados, avisadas, fallidos);
    }
}
