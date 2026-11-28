import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, User, Shield, Wrench, Briefcase } from 'lucide-react';
import { chatService } from '../services/chatService';
import '../styles/Chat.css';

const Chat = ({ modoFlotante = false }) => {
  const usuarioStorage = JSON.parse(localStorage.getItem('usuario'));
  const [usuarioValido, setUsuarioValido] = useState(usuarioStorage);

  const [contactos, setContactos] = useState([]);
  const [contactoActivo, setContactoActivo] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [errorBackend, setErrorBackend] = useState('');
  const finChatRef = useRef(null);

  // 1. Cargar usuarios reales de la BD y verificar que el usuario actual exista ahí
  useEffect(() => {
    const inicializarChat = async () => {
      try {
        // Traemos TODOS los usuarios de la BD sin filtrar primero
        const todosLosUsuarios = await chatService.obtenerContactos({ id: -1 });
        
        if (!Array.isArray(todosLosUsuarios) || todosLosUsuarios.length === 0) {
          setErrorBackend("No hay usuarios cargados en la base de datos.");
          return;
        }

        // Buscamos si el usuario del localStorage realmente existe en MySQL
        let yo = todosLosUsuarios.find(u => u.id === usuarioStorage?.id);

        // Si el ID del localStorage (ej: 14) fue borrado de la BD, usamos el primer usuario de ese mismo rol en la BD
        if (!yo) {
          yo = todosLosUsuarios.find(u => u.rol === usuarioStorage?.rol) || todosLosUsuarios.at(0);
          setUsuarioValido(yo);
        }

        // Filtramos la lista de contactos sacándome a mí mismo
        const otrosUsuarios = todosLosUsuarios.filter(u => u.id !== yo.id);
        const filtrados = yo.rol === 'Cliente'
          ? otrosUsuarios.filter(c => c.rol === 'Administrador' || c.rol === 'Supervisor')
          : otrosUsuarios;

        setContactos(filtrados);
        if (filtrados.length > 0 && !contactoActivo) {
          setContactoActivo(filtrados.at(0));
        }
      } catch (err) {
        setErrorBackend("Error al conectar con el servidor de usuarios.");
      }
    };

    inicializarChat();
  }, []);

  // 2. Cargar conversación real desde MySQL
  useEffect(() => {
    if (!usuarioValido?.id || !contactoActivo?.id) return;

    let activo = true;
    let intervalo = null;

    const cargarHistorial = async () => {
      try {
        const data = await chatService.obtenerConversacion(usuarioValido.id, contactoActivo.id);
        if (!activo) return;

        setErrorBackend('');
        const charlaExacta = data.filter((m) => {
          const remId = m.remitente?.id ?? m.remitenteId;
          const destId = m.destinatario?.id ?? m.destinatarioId;
          return (
            (remId === usuarioValido.id && destId === contactoActivo.id) ||
            (remId === contactoActivo.id && destId === usuarioValido.id)
          );
        });
        setMensajes(charlaExacta);
      } catch (err) {
        if (!activo) return;
        const msgError = err.response?.data?.message || err.response?.data || "No se pudo cargar la conversación.";
        setErrorBackend(typeof msgError === 'string' ? msgError : "Error 400 al consultar el chat.");
        // Frenamos el intervalo para no spamear la consola si hay error
        if (intervalo) clearInterval(intervalo);
      }
    };

    cargarHistorial();
    intervalo = setInterval(cargarHistorial, 3000);

    return () => {
      activo = false;
      if (intervalo) clearInterval(intervalo);
    };
  }, [usuarioValido?.id, contactoActivo?.id]);

  useEffect(() => {
    finChatRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes]);

  const manejarEnvio = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim() || !contactoActivo?.id || !usuarioValido?.id) return;

    const textoAEnviar = nuevoMensaje.trim();
    setNuevoMensaje('');

    const mensajeTemporal = {
      id: Date.now(),
      remitente: { id: usuarioValido.id, nombre: usuarioValido.nombre },
      destinatario: { id: contactoActivo.id },
      mensaje: textoAEnviar,
      fecha: new Date().toISOString()
    };

    setMensajes((prev) => [...prev, mensajeTemporal]);

    try {
      const guardadoEnBD = await chatService.enviarMensaje(
        usuarioValido.id,
        contactoActivo.id,
        textoAEnviar
      );
      setMensajes((prev) =>
        prev.map((m) => (m.id === mensajeTemporal.id ? guardadoEnBD : m))
      );
    } catch (error) {
      const msgError = error.response?.data?.message || "No se pudo enviar el mensaje.";
      setErrorBackend(msgError);
    }
  };

  const formatearHora = (fechaRaw) => {
    if (!fechaRaw) return '';
    const fecha = new Date(fechaRaw);
    if (isNaN(fecha.getTime())) return '';
    return fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const obtenerIconoRol = (rol) => {
    switch ((rol || '').toLowerCase()) {
      case 'administrador': return <Shield size={14} />;
      case 'supervisor': return <Briefcase size={14} />;
      case 'operario': return <Wrench size={14} />;
      default: return <User size={14} />;
    }
  };

  return (
    <div className={`af-chat-wrapper ${modoFlotante ? 'flotante' : 'pantalla-completa'}`}>
      <aside className="af-chat-sidebar">
        <div className="af-chat-sidebar-header">
          <div>
            <h3>Mensajería AgroFlow</h3>
            <span className="af-chat-mi-rol">
              {usuarioValido?.nombre} ({usuarioValido?.rol})
            </span>
          </div>
        </div>

        <div className="af-chat-contactos">
          {contactos.map((c) => (
            <div
              key={c.id}
              className={`af-contacto-card ${contactoActivo?.id === c.id ? 'activo' : ''}`}
              onClick={() => setContactoActivo(c)}
            >
              <div className="af-contacto-avatar">
                {c.nombre?.charAt(0).toUpperCase()}
              </div>
              <div className="af-contacto-datos">
                <strong>{c.nombre} {c.apellido || ''}</strong>
                <span className={`af-rol-pill ${(c.rol || '').toLowerCase()}`}>
                  {obtenerIconoRol(c.rol)} {c.rol}
                </span>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <section className="af-chat-main">
        {contactoActivo ? (
          <>
            <header className="af-chat-header">
              <div className="af-contacto-avatar grande">
                {contactoActivo.nombre?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4>{contactoActivo.nombre} {contactoActivo.apellido || ''}</h4>
                <span className={`af-rol-pill ${(contactoActivo.rol || '').toLowerCase()}`}>
                  {contactoActivo.rol}
                </span>
              </div>
            </header>

            {errorBackend && (
              <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '8px 16px', fontSize: '12px', fontWeight: 'bold' }}>
                ⚠️ {errorBackend}
              </div>
            )}

            <div className="af-chat-mensajes">
              {mensajes.length === 0 ? (
                <div className="af-chat-empty">
                  <MessageSquare size={32} opacity={0.3} />
                  <p>Iniciá una conversación con {contactoActivo.nombre}</p>
                </div>
              ) : (
                mensajes.map((msg) => {
                  const idRemitente = msg.remitente?.id ?? msg.remitenteId;
                  const esMio = idRemitente === usuarioValido?.id;
                  const textoMostrar = String(
                    msg.mensaje ?? msg.textoMensaje ?? msg.contenido ?? msg.texto ?? ''
                  ).replace(/^"|"$/g, '');
                  const fechaMostrar = msg.fecha ?? msg.fechaEnvio ?? msg.hora;

                  return (
                    <div key={msg.id} className={`af-msg-row ${esMio ? 'mio' : 'otro'}`}>
                      <div className="af-msg-bubble">
                        {!esMio && (
                          <span className="af-msg-sender">
                            {msg.remitente?.nombre || contactoActivo.nombre}
                          </span>
                        )}
                        <p>{textoMostrar}</p>
                        <span className="af-msg-time">{formatearHora(fechaMostrar)}</span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={finChatRef} />
            </div>

            <form className="af-chat-form" onSubmit={manejarEnvio}>
              <input
                type="text"
                placeholder={`Escribir mensaje a ${contactoActivo.nombre}...`}
                value={nuevoMensaje}
                onChange={(e) => setNuevoMensaje(e.target.value)}
              />
              <button type="submit">
                <Send size={18} />
                <span>Enviar</span>
              </button>
            </form>
          </>
        ) : (
          <div className="af-chat-empty">Seleccioná un contacto para chatear</div>
        )}
      </section>
    </div>
  );
};

export default Chat;
