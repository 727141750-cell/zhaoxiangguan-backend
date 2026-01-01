// 造像馆 - 后端API服务
// 使用即梦4.1模型生成图片

const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 即梦API配置
const JIMENG_API_KEY = 'TnpOak9XSTRZemRpWTJFNU5EQXpNR0l5TVRObU16WTFZMlprTlRkaU5tUQ==';
const JIMENG_API_URL = 'https://ai.jimeng.jianying.com/api/v1/text2image/generate';

// 风格对应的提示词
const stylePrompts = {
    '油画': 'oil painting style, classical art, Renaissance portrait, warm tones, brush strokes visible, masterpiece',
    '水彩': 'watercolor painting style, soft pastel colors, gentle and dreamy, artistic, ethereal, delicate',
    '水墨': 'Chinese ink wash painting style, traditional Chinese art, black and white, minimalist, elegant',
    '二次元': 'anime style, manga art, vibrant colors, Japanese animation style, kawaii, detailed illustration',
    '胶片': 'vintage film photography, 90s Hong Kong style, retro, nostalgic, grainy texture, nostalgic mood',
    '落日': 'beach sunset, golden hour lighting, warm orange and pink sky, romantic atmosphere, beautiful seascape',
    '雪山': 'snowy mountain landscape, majestic peaks, cold blue tones, epic scenery, breathtaking view',
    '樱花': 'cherry blossom garden, pink petals falling, spring time, Japanese garden, dreamy atmosphere',
    '古城': 'ancient Chinese town, traditional architecture, narrow streets, red lanterns, nostalgic mood',
    '森系': 'forest photography, natural light, green foliage, peaceful, cottagecore style, nature'
};

// 健康检查
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: '造像馆API服务运行中' });
});

// 图片生成接口
app.post('/api/generate', async (req, res) => {
    try {
        const { style, imageBase64 } = req.body;

        if (!style || !stylePrompts[style]) {
            return res.status(400).json({
                success: false,
                message: '无效的风格参数'
            });
        }

        console.log(`收到生成请求，风格: ${style}`);

        // 构建提示词
        const basePrompt = stylePrompts[style];
        let prompt = '';

        if (imageBase64) {
            // 如果有上传的图片，使用图生图模式
            prompt = `Transform this photo into ${basePrompt} style. Keep the main subject but apply the artistic style.`;
        } else {
            // 纯文本生成模式
            prompt = `A beautiful portrait photo in ${basePrompt} style, high quality, detailed, professional photography`;
        }

        console.log('调用即梦API...');

        // 调用即梦API
        const response = await fetch(JIMENG_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${JIMENG_API_KEY}`
            },
            body: JSON.stringify({
                prompt: prompt,
                model: 'jimeng-4.1',
                size: '1024x1024',
                n: 1,
                seed: Math.floor(Math.random() * 1000000)
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('即梦API错误:', errorText);
            throw new Error(`API调用失败: ${response.status}`);
        }

        const data = await response.json();
        console.log('即梦API响应:', JSON.stringify(data, null, 2));

        // 解析响应获取图片URL
        let imageUrl = '';

        if (data.code === 0 && data.data && data.data[0] && data.data[0].url) {
            imageUrl = data.data[0].url;
        } else if (data.image_url) {
            imageUrl = data.image_url;
        } else if (data.url) {
            imageUrl = data.url;
        } else if (data.data && data.data.url) {
            imageUrl = data.data.url;
        }

        if (!imageUrl) {
            console.error('无法解析图片URL:', data);
            throw new Error('无法从API响应中获取图片URL');
        }

        console.log('生成成功，图片URL:', imageUrl);

        res.json({
            success: true,
            data: {
                url: imageUrl,
                style: style,
                prompt: prompt
            },
            message: '图片生成成功'
        });

    } catch (error) {
        console.error('生成失败:', error);
        res.status(500).json({
            success: false,
            message: '图片生成失败: ' + error.message
        });
    }
});

// 获取可用风格列表
app.get('/api/styles', (req, res) => {
    res.json({
        success: true,
        data: Object.keys(stylePrompts).map(key => ({
            value: key,
            name: key,
            prompt: stylePrompts[key]
        }))
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
    ╔══════════════════════════════════════╗
    ║   造像馆 API 服务                   ║
    ║   运行在: http://localhost:${PORT}     ║
    ║   API文档:                           ║
    ║   - POST /api/generate              ║
    ║   - GET  /api/styles                ║
    ║   - GET  /api/health                ║
    ╚══════════════════════════════════════╝
    `);
});

module.exports = app;
