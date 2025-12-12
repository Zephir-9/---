const express = require('express');
const cors = require('cors');
const axios = require('axios');
const app = express();

// Мидлвары
app.use(cors());
app.use(express.json());

// Токен Telegram бота (хранится на сервере, скрыт от пользователей)
const TELEGRAM_BOT_TOKEN = '8417466431:AAH1DQQZLp7aBN6ndcRp2o6glYfeeu92-fw';
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

// Хранилище для временных данных (в продакшене используйте базу данных)
let chatIdStore = null;

// 1. Проверка здоровья сервера
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Сервер работает' });
});

// 2. Получение chat_id пользователя
app.post('/get-chat-id', async (req, res) => {
    try {
        // Получаем последние обновления от Telegram
        const response = await axios.get(`${TELEGRAM_API_URL}/getUpdates`);
        
        if (response.data.ok && response.data.result.length > 0) {
            // Берем последнее сообщение
            const lastUpdate = response.data.result[response.data.result.length - 1];
            const chatId = lastUpdate.message?.chat?.id || lastUpdate.my_chat_member?.chat?.id;
            
            if (chatId) {
                chatIdStore = chatId;
                
                // Отправляем приветственное сообщение
                await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
                    chat_id: chatId,
                    text: '✅ Вы успешно подключили бота к игре "Крестики-нолики"!\n\nТеперь вы будете получать уведомления о результатах игры и промокоды при победах!',
                    parse_mode: 'HTML'
                });
                
                return res.json({ 
                    success: true, 
                    chatId: chatId,
                    message: 'Chat_id успешно получен' 
                });
            }
        }
        
        res.json({ 
            success: false, 
            message: 'Отправьте сообщение боту в Telegram' 
        });
        
    } catch (error) {
        console.error('Ошибка получения chat_id:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Ошибка сервера при получении chat_id' 
        });
    }
});

// 3. Отправка сообщения через бота
app.post('/send-message', async (req, res) => {
    try {
        const { chatId, message } = req.body;
        
        if (!chatId || !message) {
            return res.status(400).json({ 
                success: false, 
                error: 'Отсутствует chatId или message' 
            });
        }
        
        // Отправляем сообщение через Telegram API
        const response = await axios.post(`${TELEGRAM_API_URL}/sendMessage`, {
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML'
        });
        
        if (response.data.ok) {
            res.json({ 
                success: true, 
                message: 'Сообщение успешно отправлено' 
            });
        } else {
            res.status(500).json({ 
                success: false, 
                error: 'Ошибка Telegram API' 
            });
        }
        
    } catch (error) {
        console.error('Ошибка отправки сообщения:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Ошибка при отправке сообщения' 
        });
    }
});

// 4. Получение информации о боте (для админки)
app.get('/bot-info', (req, res) => {
    // Только для админов, можно добавить аутентификацию
    res.json({
        botName: 'Крестики-нолики Бот',
        status: 'активен',
        totalUsers: chatIdStore ? 1 : 0
    });
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Telegram бот токен: ${TELEGRAM_BOT_TOKEN.substring(0, 10)}...`);
});