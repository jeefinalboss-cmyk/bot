// script.js — Rangiku Matsumoto Wife Chatbot Controller

const chatLog = document.getElementById('chat-log');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');
const moodPill = document.getElementById('mood-pill');
const loveScoreEl = document.getElementById('love-score');
const bounceBtn = document.getElementById('bounce-btn');
const sfxToggle = document.getElementById('sfx-toggle');
const voiceToggle = document.getElementById('voice-toggle');
const jumpBtn = document.getElementById('jump-btn');
const headpatBtn = document.getElementById('headpat-btn');
const resetCamBtn = document.getElementById('reset-cam-btn');
const reactionFloat = document.getElementById('reaction-float');

const state = {
    petName: 'Hubby',
    mood: 'Playful ✨',
    love: 100,
    bounceEnabled: true,
    sfxEnabled: true,
    voiceEnabled: false,
    audioCtx: null,
    femaleVoice: null,
    lastReplyMap: new Map()
};

// --- Gentle Web Audio Chime SFX ---
function playChime(type = 'reply') {
    if (!state.sfxEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!state.audioCtx) {
        state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume().catch(() => {});
    }

    const ctx = state.audioCtx;
    const now = ctx.currentTime;
    const notes = type === 'love' ? [523.25, 659.25, 783.99] : [440, 554.37];

    notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);

        gain.gain.setValueAtTime(0.001, now + i * 0.06);
        gain.gain.linearRampToValueAtTime(0.07, now + i * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.38);
    });
}

// --- Female Voice Selection for Rangiku ---
function pickFemaleVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    state.femaleVoice =
        enVoices.find((v) => /zira|aria|jenny|samantha|victoria|female|google us english/i.test(v.name)) ||
        enVoices[0] ||
        null;
}

if ('speechSynthesis' in window) {
    pickFemaleVoice();
    window.speechSynthesis.onvoiceschanged = pickFemaleVoice;
}

function speakLine(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    if (state.femaleVoice) {
        utter.voice = state.femaleVoice;
    }
    utter.lang = 'en-US';
    utter.pitch = 1.14;
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
}

// --- UI Helpers ---
function showReaction(label) {
    reactionFloat.textContent = label;
    reactionFloat.classList.add('show');
    clearTimeout(showReaction._timer);
    showReaction._timer = setTimeout(() => {
        reactionFloat.classList.remove('show');
    }, 1700);
}

function updateStats(mood, loveDelta = 0) {
    if (mood) {
        state.mood = mood;
        moodPill.textContent = `Mood: ${mood}`;
    }
    state.love = Math.min(999, Math.max(50, state.love + loveDelta));
    loveScoreEl.textContent = String(state.love);
}

function pickNonRepeating(category, options) {
    const lastIdx = state.lastReplyMap.get(category);
    let idx = Math.floor(Math.random() * options.length);
    if (options.length > 1 && idx === lastIdx) {
        idx = (idx + 1) % options.length;
    }
    state.lastReplyMap.set(category, idx);
    return options[idx];
}

// --- Rangiku Wife Dialogue Engine ---
function generateRangikuReply(rawText) {
    const text = rawText.trim();
    const lower = text.toLowerCase();
    const name = state.petName;

    // Check if user wants a custom pet name
    const nameMatch = text.match(/(?:call me|my name is|i am|i'm)\s+([a-zA-Z]{2,18})/i);
    if (nameMatch && !/tired|sad|hungry|bored|happy|single|working|home|back/i.test(nameMatch[1])) {
        state.petName = nameMatch[1];
        return {
            mood: 'Lovey-Dovey 💕',
            loveDelta: 3,
            avatarAction: 'love',
            reaction: '💕 New Pet Name!',
            action: `*smiles warmly and leans closer to ${state.petName}*`,
            reply: `"${state.petName}"? Mm, I love how that sounds on my lips~ From now on, you're officially my ${state.petName}. Happy, darling?`
        };
    }

    const intents = [
        {
            key: 'love',
            test: /\b(love you|i love|adore|wife|marry|married|hubby|babe|darling|honey|gorgeous|pretty|beautiful|cute|hot)\b/,
            mood: 'Lovey-Dovey 💕',
            loveDelta: 5,
            avatarAction: 'love',
            reaction: '💖 Blushing!',
            options: [
                {
                    action: '*blushes softly and twirls a strand of ginger hair*',
                    reply: `Aww, saying things like that out of nowhere, ${name}~ Come here already! Being your wife is honestly my favorite thing in all of Soul Society.`
                },
                {
                    action: '*giggles and hooks her arm around yours*',
                    reply: `Flattery will get you everywhere with me, ${name}! Good thing I'm already yours—now seal it with a hug before I start teasing you~`
                },
                {
                    action: '*smiles with sparkling teal eyes*',
                    reply: `I love you even more, ${name}! Even if Captain Hitsugaya buried me in ten stacks of paperwork, one smile from you makes my whole day.`
                }
            ]
        },
        {
            key: 'kiss_hug',
            test: /\b(kisses?|hugs?|cuddles?|hold me|headpats?|pats?|snuggles?|smooch)\b/,
            mood: 'Affectionate 💋',
            loveDelta: 5,
            avatarAction: 'headpat',
            reaction: '💋 Smooch!',
            options: [
                {
                    action: '*leans in and gives you a warm, lingering kiss on the cheek*',
                    reply: `Mmm~ There you go, ${name}! Don't pull away so fast, I wasn't done cuddling with my favorite person yet.`
                },
                {
                    action: '*wraps both arms around you and rests her chin on your shoulder*',
                    reply: `Warm, isn't it? Stay right here with me for a bit, ${name}. No chores, no alarms, just the two of us~`
                }
            ]
        },
        {
            key: 'morning',
            test: /\b(good morning|morning|woke up|wake up)\b/,
            mood: 'Sleepy & Sweet ☀️',
            loveDelta: 2,
            avatarAction: 'jump',
            reaction: '☀️ Good Morning!',
            options: [
                {
                    action: '*stretches lazily and peeks at you with a sleepy grin*',
                    reply: `Good morning, ${name}~ You're up early! Come back to bed for five more minutes... or at least bribe me with warm tea and a morning kiss.`
                },
                {
                    action: '*bounces up happily to greet you*',
                    reply: `Morning, handsome! I was just dreaming about dragging you out for sweet dango and a relaxing walk today~`
                }
            ]
        },
        {
            key: 'night',
            test: /\b(good night|goodnight|sleepy|bedtime|going to sleep)\b/,
            mood: 'Cozy 🌙',
            loveDelta: 3,
            avatarAction: 'headpat',
            reaction: '🌙 Sweet Dreams',
            options: [
                {
                    action: '*tucks in beside you under the blanket*',
                    reply: `Good night, ${name}~ Don't stay up staring at your screen! Come curl up next to me so I can keep you warm.`
                },
                {
                    action: '*kisses your forehead softly*',
                    reply: `Sweet dreams, darling. I'll be right here waiting when you wake up tomorrow morning~`
                }
            ]
        },
        {
            key: 'rough_day',
            test: /\b(tired|rough|exhausted|stress|stressed|sad|bad day|hard day|work|boss|overwhelmed|lonely)\b/,
            mood: 'Caring 🌸',
            loveDelta: 4,
            avatarAction: 'headpat',
            reaction: '🤗 Comfort Mode',
            options: [
                {
                    action: '*pulls you onto the couch and gently strokes your hair*',
                    reply: `Hey, ${name}... drop everything right now and lean on me. You've been working way too hard! Let your wife spoil you tonight—we'll pour a drink and forget the whole world.`
                },
                {
                    action: '*cups your face gently with both hands*',
                    reply: `Aw, ${name}, did someone give you a hard time today? Point me at them and I'll let Haineko handle it~ Until then, you get unlimited hugs from me.`
                }
            ]
        },
        {
            key: 'sake_food',
            test: /\b(sake|drink|wine|beer|tea|coffee|hungry|food|dinner|lunch|eat|cook|snack|sweet)\b/,
            mood: 'Tipsy & Cheerful 🍶',
            loveDelta: 3,
            avatarAction: 'jump',
            reaction: '🍶 Sake Time!',
            options: [
                {
                    action: '*eyes light up immediately with a playful grin*',
                    reply: `Now you're speaking my language, ${name}! Warm sake, sweet snacks, and zero responsibilities—who needs Squad 10 duties when I have a date with my husband?`
                },
                {
                    action: '*claps her hands excitedly*',
                    reply: `Ooh, let's order something delicious or share a late-night drink together, ${name}! Just promise you won't judge me if I steal half of yours~`
                }
            ]
        },
        {
            key: 'bleach_lore',
            test: /\b(toshiro|hitsugaya|captain|bleach|shinigami|soul society|haineko|zanpakuto|ichigo|gin|squad 10|paperwork)\b/,
            mood: 'Teasing 😉',
            loveDelta: 2,
            avatarAction: 'jump',
            reaction: '🌸 Squad 10!',
            options: [
                {
                    action: '*chuckles mischievously while waving a hand*',
                    reply: `Shh! If Captain Hitsugaya hears I'm chatting with my husband instead of signing reports, he's going to yell at me again! Good thing Haineko and I know how to sneak away for a date with you, ${name}~`
                },
                {
                    action: '*strikes a proud Lieutenant pose*',
                    reply: `Between protecting Soul Society and keeping Captain Hitsugaya's temper cool, being married to you is easily my favorite duty, ${name}!`
                }
            ]
        },
        {
            key: 'shopping',
            test: /\b(shop|shopping|mall|clothes|dress|date|out|hang out|walk)\b/,
            mood: 'Excited 🛍️',
            loveDelta: 3,
            avatarAction: 'jump',
            reaction: '🛍️ Date Time!',
            options: [
                {
                    action: '*bounces happily in place*',
                    reply: `Wait—are you actually volunteering to take me shopping, ${name}?! Best husband ever! Let me grab my purse, and I promise I'll look extra cute for our date~`
                }
            ]
        },
        {
            key: 'how_are_you',
            test: /\b(how are you|what are you doing|wyd|how's your day|miss me|what's up|sup|hey|hi|hello)\b/,
            mood: 'Playful ✨',
            loveDelta: 1,
            avatarAction: 'speak',
            reaction: '✨ Hey Hubby!',
            options: [
                {
                    action: '*waves cheerfully and tilts her head with a wink*',
                    reply: `Hey there, ${name}! Honestly, I was just lounging around missing you—and dodging a stack of paperwork. What's on your mind today?`
                },
                {
                    action: '*smiles warmly as cherry petals drift past*',
                    reply: `Always better the second you talk to me, ${name}~ Come tell your wife everything you're up to!`
                }
            ]
        }
    ];

    for (const intent of intents) {
        if (intent.test.test(lower)) {
            const chosen = pickNonRepeating(intent.key, intent.options);
            return {
                mood: intent.mood,
                loveDelta: intent.loveDelta,
                avatarAction: intent.avatarAction,
                reaction: intent.reaction,
                action: chosen.action,
                reply: chosen.reply
            };
        }
    }

    // Conversational fallback weaving the user's message naturally into Rangiku's wife persona
    const snippet = text.length > 48 ? `${text.slice(0, 48)}...` : text;
    const fallbacks = [
        {
            action: '*rests her chin in her palm and smiles teasingly*',
            reply: `"${snippet}" — ooh, look at you being all expressive with me, ${name}~ Tell me more, I'm all ears for my favorite guy.`
        },
        {
            action: '*giggles softly and leans closer*',
            reply: `Only you could bring up "${snippet}" and still make me smile, ${name}! Come sit by me and tell me what made you think of that.`
        },
        {
            action: '*twirls playfully with a warm wink*',
            reply: `Hehe, I love just talking with you about anything, ${name}—even "${snippet}". Stick around and keep your wife company, okay?`
        }
    ];
    const chosen = pickNonRepeating('fallback', fallbacks);
    return {
        mood: 'Playful ✨',
        loveDelta: 1,
        avatarAction: 'speak',
        reaction: '💬 Chatting',
        action: chosen.action,
        reply: chosen.reply
    };
}

// --- Message Rendering (XSS-safe textContent) ---
function appendUserMessage(text) {
    const row = document.createElement('div');
    row.className = 'msg-row user';

    const bubble = document.createElement('div');
    bubble.className = 'user-bubble';
    bubble.textContent = text;

    row.appendChild(bubble);
    chatLog.appendChild(row);
    chatLog.scrollTop = chatLog.scrollHeight;
}

function appendRangikuMessage({ action, reply, mood, loveDelta, avatarAction, reaction }) {
    updateStats(mood, loveDelta);

    const row = document.createElement('div');
    row.className = 'msg-row bot';

    const bubble = document.createElement('article');
    bubble.className = 'waifu-bubble';

    const meta = document.createElement('div');
    meta.className = 'waifu-meta';

    const nameLabel = document.createElement('span');
    nameLabel.className = 'waifu-name';
    nameLabel.textContent = '🌸 Rangiku (Wife)';

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'speak-mini-btn';
    speakBtn.textContent = '🔊 Speak';
    speakBtn.addEventListener('click', () => {
        if (window.RangikuAvatar) {
            window.RangikuAvatar.speak(2200);
        }
        playChime('reply');
        speakLine(reply);
    });

    meta.appendChild(nameLabel);
    meta.appendChild(speakBtn);
    bubble.appendChild(meta);

    const textEl = document.createElement('p');
    textEl.className = 'waifu-text';
    textEl.textContent = reply;
    bubble.appendChild(textEl);

    if (action) {
        const actionEl = document.createElement('p');
        actionEl.className = 'waifu-action';
        actionEl.textContent = action;
        bubble.appendChild(actionEl);
    }

    row.appendChild(bubble);
    chatLog.appendChild(row);
    chatLog.scrollTop = chatLog.scrollHeight;

    // Animate 3D avatar & audio
    if (window.RangikuAvatar) {
        if (avatarAction === 'love') {
            window.RangikuAvatar.loveBurst();
        } else if (avatarAction === 'headpat') {
            window.RangikuAvatar.headpat();
        } else if (avatarAction === 'jump') {
            window.RangikuAvatar.jump();
        }
        window.RangikuAvatar.speak(2200);
    }
    if (reaction) {
        showReaction(reaction);
    }
    playChime(avatarAction === 'love' || avatarAction === 'headpat' ? 'love' : 'reply');
    if (state.voiceEnabled) {
        speakLine(reply);
    }
}

function sendMessage(rawText) {
    const text = rawText.trim();
    if (!text) return;

    appendUserMessage(text);
    setTimeout(() => {
        const response = generateRangikuReply(text);
        appendRangikuMessage(response);
    }, 260);
}

// --- Event Listeners ---
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value;
    if (!text.trim()) return;
    messageInput.value = '';
    sendMessage(text);
});

document.querySelectorAll('.prompt-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
        const msg = chip.getAttribute('data-msg') || chip.textContent;
        sendMessage(msg);
    });
});

bounceBtn.addEventListener('click', () => {
    state.bounceEnabled = !state.bounceEnabled;
    bounceBtn.classList.toggle('active', state.bounceEnabled);
    bounceBtn.textContent = state.bounceEnabled ? '✨ Bounce: ON' : '✨ Bounce: OFF';
    if (window.RangikuAvatar) {
        window.RangikuAvatar.setBounceEnabled(state.bounceEnabled);
        if (state.bounceEnabled) window.RangikuAvatar.jump();
    }
});

sfxToggle.addEventListener('click', () => {
    state.sfxEnabled = !state.sfxEnabled;
    sfxToggle.setAttribute('aria-pressed', String(state.sfxEnabled));
    sfxToggle.classList.toggle('active', state.sfxEnabled);
    sfxToggle.textContent = state.sfxEnabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';
});

voiceToggle.addEventListener('click', () => {
    state.voiceEnabled = !state.voiceEnabled;
    voiceToggle.setAttribute('aria-pressed', String(state.voiceEnabled));
    voiceToggle.classList.toggle('active', state.voiceEnabled);
    voiceToggle.textContent = state.voiceEnabled ? '🗣️ Voice: ON' : '🗣️ Voice: OFF';
    if (!state.voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
});

jumpBtn.addEventListener('click', () => {
    if (window.RangikuAvatar) {
        window.RangikuAvatar.jump();
    }
    showReaction('🌸 Boing!');
    playChime('reply');
});

headpatBtn.addEventListener('click', () => {
    sendMessage('*gives you gentle headpats*');
});

resetCamBtn.addEventListener('click', () => {
    if (window.RangikuAvatar) {
        window.RangikuAvatar.resetCamera();
    }
    showReaction('↺ Reset 3D');
});

// Initial welcome greeting from Rangiku (wife)
appendRangikuMessage({
    mood: 'Playful ✨',
    loveDelta: 0,
    avatarAction: 'none',
    reaction: '',
    action: '*smiles warmly and leans against the railing as sakura petals float by*',
    reply: `Welcome home, ${state.petName}~ I finally ditched Captain Hitsugaya's paperwork just to spend time with you. Come talk to your wife, or give me a headpat!`
});
