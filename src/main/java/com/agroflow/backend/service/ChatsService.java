package com.agroflow.backend.service;

import com.agroflow.backend.model.Chats;
import com.agroflow.backend.model.Usuario;
import com.agroflow.backend.repository.ChatsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ChatsService {

    @Autowired
    private ChatsRepository chatsRepository;

    @Autowired
    private ActividadesService actividadesService;

    public Chats enviarMensaje(Usuario remitente, Usuario destinatario, String textoMensaje) {
        if (remitente == null || destinatario == null) {
            throw new RuntimeException("Error: El remitente y el destinatario deben ser usuarios válidos.");
        }

        if (textoMensaje == null || textoMensaje.trim().isEmpty()) {
            throw new RuntimeException("Error: El contenido del mensaje no puede estar vacío.");
        }

        Chats nuevoMensaje = new Chats(destinatario, remitente, textoMensaje);
        Chats guardado = chatsRepository.save(nuevoMensaje);

        if ("Cliente".equalsIgnoreCase(remitente.getRol())) {
            actividadesService.registrarAccion(remitente, "Envió un mensaje de soporte al usuario ID: " + destinatario.getId());
        } else {
            actividadesService.registrarAccion(remitente, "Respondió un mensaje de soporte al usuario ID: " + destinatario.getId());
        }

        return guardado;
    }

    public List<Chats> obtenerConversacionEntreUsuarios(Usuario usuarioConsulta, Integer idOtroUsuario) {
        if (usuarioConsulta == null) {
            throw new RuntimeException("Acceso denegado: Usuario no autenticado.");
        }

        Integer miId = usuarioConsulta.getId();

        // Traemos los mensajes y filtramos exactamente los cruzados entre miId y idOtroUsuario
        return chatsRepository.findAll().stream()
                .filter(c -> c.getRemitente() != null && c.getDestinatario() != null)
                .filter(c -> 
                    (c.getRemitente().getId().equals(miId) && c.getDestinatario().getId().equals(idOtroUsuario)) ||
                    (c.getRemitente().getId().equals(idOtroUsuario) && c.getDestinatario().getId().equals(miId))
                )
                .collect(Collectors.toList());
    }
}
