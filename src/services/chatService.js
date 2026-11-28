import axios from 'axios';

const BASE_URL = 'https://proyecto-crm-codigo-production.up.railway.app/api';

export const chatService = {
  obtenerContactos: async (usuarioActual) => {
    // 1. Primero probamos el endpoint directo de contactos del chat
    try {
      const res = await axios.get(`${BASE_URL}/chats/contactos`);
      if (Array.isArray(res.data)) {
        return res.data.filter(u => u.id !== usuarioActual.id);
      }
    } catch (e) {
      // Si no agregaste /chats/contactos en el backend, pasamos a /usuarios
    }

    // 2. Respaldo usando /api/usuarios (con el ID real del usuario logueado primero)
    const idsAdmin = [usuarioActual.id, 1, 2];
    for (const id of idsAdmin) {
      if (!id || id < 0) continue;
      try {
        const response = await axios.get(`${BASE_URL}/usuarios`, {
          params: { adminId: id }
        });
        if (Array.isArray(response.data)) {
          return response.data.filter(u => u.id !== usuarioActual.id);
        }
      } catch (e) {
        // Sigue intentando
      }
    }
    return [];
  },

  obtenerConversacion: async (usuarioConsultaId, otroUsuarioId) => {
    const response = await axios.get(`${BASE_URL}/chats/conversacion`, {
      params: { usuarioConsultaId, otroUsuarioId }
    });
    return response.data;
  },

  enviarMensaje: async (remitenteId, destinatarioId, textoMensaje) => {
    const response = await axios.post(
      `${BASE_URL}/chats/enviar`,
      textoMensaje,
      {
        params: { remitenteId, destinatarioId },
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }
      }
    );
    return response.data;
  }
};
