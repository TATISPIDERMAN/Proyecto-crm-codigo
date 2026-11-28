package com.agroflow.backend.controller;

import com.agroflow.backend.model.Chats;
import com.agroflow.backend.model.Usuario;
import com.agroflow.backend.repository.UsuarioRepository;
import com.agroflow.backend.service.ChatsService;
import com.agroflow.backend.service.UsuarioService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/chats")
@CrossOrigin(origins = "*")
public class ChatsController {

    @Autowired
    private ChatsService chatsService;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    // Nuevo endpoint abierto para listar contactos reales sin exponer contraseñas
    @GetMapping("/contactos")
    public ResponseEntity<List<Map<String, Object>>> listarContactos() {
        List<Map<String, Object>> contactos = usuarioRepository.findAll().stream()
                .map(u -> {
                    Map<String, Object> dto = new HashMap<>();
                    dto.put("id", u.getId());
                    dto.put("nombre", u.getNombre());
                    dto.put("apellido", u.getApellido());
                    dto.put("rol", u.getRol());
                    return dto;
                })
                .collect(Collectors.toList());
        return ResponseEntity.ok(contactos);
    }

    @PostMapping("/enviar")
    public ResponseEntity<Chats> enviarMensaje(@RequestParam Integer remitenteId, 
                                               @RequestParam Integer destinatarioId, 
                                               @RequestBody String mensaje) {
        Usuario remitente = usuarioService.obtenerPorId(remitenteId)
                .orElseThrow(() -> new RuntimeException("Remitente no encontrado"));
        Usuario destinatario = usuarioService.obtenerPorId(destinatarioId)
                .orElseThrow(() -> new RuntimeException("Destinatario no encontrado"));
        
        return ResponseEntity.ok(chatsService.enviarMensaje(remitente, destinatario, mensaje));
    }

    @GetMapping("/conversacion")
    public ResponseEntity<List<Chats>> obtenerConversacion(@RequestParam Integer usuarioConsultaId, 
                                                           @RequestParam Integer otroUsuarioId) {
        Usuario usuarioConsulta = usuarioService.obtenerPorId(usuarioConsultaId)
                .orElseThrow(() -> new RuntimeException("Usuario en consulta no encontrado"));
                
        return ResponseEntity.ok(chatsService.obtenerConversacionEntreUsuarios(usuarioConsulta, otroUsuarioId));
    }
}
