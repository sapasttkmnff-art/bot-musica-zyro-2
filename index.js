require('dotenv').config();
const express = require('express');
const app = express();

// Servidor web para estabilidad en la nube
app.get('/', (req, res) => res.send('Bot de Zyro está en línea.'));
app.listen(process.env.PORT || 3000);

// FORZAR MOTOR FFMEG ESTABLE
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
process.env.FFMPEG_PATH = ffmpegPath;

const { Client, GatewayIntentBits } = require('discord.js');
const { Player } = require('discord-player');
const { YoutubeiExtractor } = require("discord-player-youtubei");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ]
});

// CONFIGURACIÓN DEL REPRODUCTOR (ÚLTIMO RECURSO)
const player = new Player(client, {
    lockVoiceStateHandler: true, // Bloquea el estado de voz para evitar que Discord lo bote
    ytdlOptions: {
        quality: 'lowestaudio', // Usamos audio ligero para evitar el AbortError
        highWaterMark: 1 << 25,
        requestOptions: {
            family: 4 // Forzar IPv4 (Vital para saltar bloqueos de YouTube)
        }
    }
});

// Inicialización de motores
async function iniciarExtractores() {
    await player.extractors.register(YoutubeiExtractor, {});
    await player.extractors.loadDefault((ext) => ext !== 'YouTubeExtractor');
    console.log('✅ Motores de Zyro listos (Modo Super Estabilidad).');
}
iniciarExtractores();

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === 'play') {
        const voiceChannel = message.member.voice.channel;
        if (!voiceChannel) return message.reply('¡Métete a un canal de voz primero!');

        const query = args.join(' ');
        if (!query) return message.reply('¿Qué canción quieres escuchar?');

        const msg = await message.reply(`🔍 Buscando **${query}** en YouTube...`);

        try {
            const { track } = await player.play(voiceChannel, query, {
                nodeOptions: {
                    metadata: message,
                    bufferingTimeout: 60000, // 1 minuto de paciencia extrema
                    leaveOnEnd: false,
                    selfDeaf: false // Desactivamos el "auto-sordera" para mejorar el handshake
                }
            });

            msg.edit(`🎶 Sonando ahora: **${track.title}**`);
        } catch (e) {
            console.error('--- ERROR DETECTADO ---');
            console.error(e);
            msg.edit('❌ No pude reproducir el audio. YouTube o tu red cortaron la conexión.');
        }
    }

    if (command === 'stop') {
        const queue = player.nodes.get(message.guild.id);
        if (queue) {
            queue.delete();
            message.reply('🛑 Música detenida.');
        }
    }
});

client.login(process.env.TOKEN);