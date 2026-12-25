// avatar3d.js — Interactive 3D Bouncing Stage for Rangiku Matsumoto

(function () {
    const canvas = document.getElementById('avatar-3d');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const img = new Image();
    img.src = 'rangiku.png';
    let imgReady = false;
    let shadowCanvas = null;

    img.onload = () => {
        imgReady = true;
        // Precompute a soft dark silhouette for 3D depth shadow behind her
        shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = img.width;
        shadowCanvas.height = img.height;
        const sctx = shadowCanvas.getContext('2d');
        sctx.drawImage(img, 0, 0);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = 'rgba(10, 2, 16, 0.72)';
        sctx.fillRect(0, 0, img.width, img.height);
    };

    const state = {
        yaw: 0.06,
        pitch: 0.03,
        targetYaw: 0.06,
        targetPitch: 0.03,
        dragging: false,
        dragMoved: false,
        lastX: 0,
        lastY: 0,
        pointerX: 0,
        pointerY: 0,

        bounceEnabled: true,
        time: 0,
        jumpY: 0,
        jumpVel: 0,
        squash: 0,

        // Secondary elastic spring for bust / hair / shawl bounce
        springY: 0,
        springVel: 0,

        speakingUntil: 0,
        blushUntil: 0,
        particles: []
    };

    function spawnParticles(type = 'petal', count = 6) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 65 + Math.random() * 95;
            state.particles.push({
                type,
                x: Math.cos(angle) * radius,
                y: type === 'heart' ? -40 + Math.random() * 90 : -180 + Math.random() * 100,
                z: Math.sin(angle) * radius,
                vx: (Math.random() - 0.5) * 16,
                vy: type === 'heart' ? -(38 + Math.random() * 34) : (20 + Math.random() * 20),
                vz: (Math.random() - 0.5) * 16,
                size: type === 'heart' ? 9 + Math.random() * 6 : 5 + Math.random() * 4,
                rot: Math.random() * Math.PI * 2,
                life: 1,
                decay: type === 'heart' ? 0.55 + Math.random() * 0.25 : 0.17 + Math.random() * 0.1
            });
        }
    }

    spawnParticles('petal', 12);

    function projectPoint(x, y, z) {
        const cy = Math.cos(state.yaw);
        const sy = Math.sin(state.yaw);
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;

        const cp = Math.cos(state.pitch);
        const sp = Math.sin(state.pitch);
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;

        const fov = 560;
        const camDist = 470;
        const depth = Math.max(120, camDist - z2);
        const scale = fov / depth;

        return {
            sx: canvas.width * 0.5 + x1 * scale,
            sy: canvas.height * 0.5 + y2 * scale,
            scale,
            z: z2
        };
    }

    function drawPedestal(bounceOffset) {
        const center = projectPoint(0, 174, 0);
        const rx = 104 * center.scale;
        const ry = 23 * center.scale * Math.max(0.35, Math.cos(state.pitch * 0.85));

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 122, 168, 0.62)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(center.sx, center.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        const discGrad = ctx.createRadialGradient(center.sx, center.sy, 4, center.sx, center.sy, rx);
        discGrad.addColorStop(0, 'rgba(255, 122, 168, 0.28)');
        discGrad.addColorStop(1, 'rgba(255, 122, 168, 0)');
        ctx.fillStyle = discGrad;
        ctx.beginPath();
        ctx.ellipse(center.sx, center.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        const shadowScale = Math.max(0.45, 1 - Math.abs(bounceOffset) * 0.007);
        ctx.fillStyle = 'rgba(6, 2, 10, 0.6)';
        ctx.beginPath();
        ctx.ellipse(center.sx, center.sy, rx * 0.58 * shadowScale, ry * 0.45 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawHeart(sx, sy, size, alpha) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath();
        const s = size * 0.5;
        ctx.moveTo(0, s * 0.7);
        ctx.bezierCurveTo(-s * 1.4, -s * 0.4, -s * 0.8, -s * 1.5, 0, -s * 0.6);
        ctx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.4, -s * 0.4, 0, s * 0.7);
        ctx.fill();
        ctx.restore();
    }

    function drawPetal(sx, sy, size, rot, alpha) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.fillStyle = '#ffb3cd';
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function draw3DRangiku(totalBounceY, squashY, squashX, now) {
        if (!imgReady) return;

        const targetHeight = canvas.height * 0.82;
        const baseScale = targetHeight / img.height;
        const drawW = img.width * baseScale * squashX;
        const drawH = targetHeight * squashY;

        const anchorX = canvas.width * 0.5;
        const anchorY = canvas.height * 0.91 + totalBounceY;
        const topY = anchorY - drawH;

        const yawCos = Math.max(0.58, Math.cos(state.yaw * 0.85));
        const yawSin = Math.sin(state.yaw);
        const pitchCos = Math.max(0.84, Math.cos(state.pitch * 0.7));

        // 1. Back 3D depth silhouette shadow for true layered 3D feel
        if (shadowCanvas) {
            ctx.save();
            ctx.globalAlpha = 0.35;
            ctx.translate(anchorX - yawSin * 14, anchorY + 3 + state.springY * 0.25);
            ctx.scale(yawCos * 1.01, pitchCos);
            ctx.drawImage(shadowCanvas, -drawW * 0.5, -drawH, drawW, drawH);
            ctx.restore();
        }

        // 2. Render Rangiku as 64 continuous 3D-projected strips (zero inter-strip gaps)
        const strips = 64;
        const srcStep = img.height / strips;
        const yCoords = new Array(strips + 1);
        for (let i = 0; i <= strips; i++) {
            const t = i / strips;
            const bustWeight = Math.exp(-Math.pow((t - 0.34) / 0.14, 2));
            const elasticOffsetY = state.springY * (0.2 + bustWeight * 0.95);
            yCoords[i] = topY + t * drawH * pitchCos + elasticOffsetY;
        }

        for (let i = 0; i < strips; i++) {
            const t = (i + 0.5) / strips; // 0 = top of head, 1 = hem
            const depthCurve = Math.sin(t * Math.PI) * 14 + (t > 0.22 && t < 0.45 ? 10 : 0);
            const stripScaleX = yawCos * (1 + depthCurve * 0.0022);
            const stripShiftX = yawSin * depthCurve * 0.85;
            const shawlWave = Math.sin(state.time * 3.6 + t * 5.0) * (t > 0.2 ? 1.5 : 0.6);

            const sy = i * srcStep;
            const dy = yCoords[i];
            const dh = Math.max(1, yCoords[i + 1] - yCoords[i] + 0.9);
            const sw = drawW * stripScaleX;
            const dx = anchorX - sw * 0.5 + stripShiftX + shawlWave * 0.3;

            ctx.drawImage(
                img,
                0,
                sy,
                img.width,
                srcStep + 0.5,
                dx,
                dy,
                sw,
                dh
            );
        }

        // 3. Soft rosy anime blush overlay when headpatted or feeling lovey-dovey
        if (now < state.blushUntil) {
            const intensity = Math.min(1, (state.blushUntil - now) / 600) * 0.36;
            const faceY = topY + drawH * 0.145 * pitchCos + state.springY * 0.25;
            const faceX = anchorX - drawW * 0.05 * yawCos + yawSin * 12;
            ctx.save();
            ctx.fillStyle = `rgba(255, 105, 145, ${intensity})`;
            ctx.beginPath();
            ctx.ellipse(faceX - 11 * yawCos, faceY, 7 * yawCos, 4, 0, 0, Math.PI * 2);
            ctx.ellipse(faceX + 11 * yawCos, faceY, 7 * yawCos, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function render(now) {
        const dt = Math.min(0.05, 1 / 60);
        state.time += dt;

        if (!state.dragging) {
            state.yaw += (state.targetYaw + state.pointerX * 0.28 - state.yaw) * 0.08;
            state.pitch += (state.targetPitch + state.pointerY * 0.12 - state.pitch) * 0.08;
        }

        const isSpeaking = now < state.speakingUntil;
        const baseBounce = state.bounceEnabled
            ? Math.sin(state.time * (isSpeaking ? 9.5 : 4.3)) * (isSpeaking ? 8.5 : 6.0)
            : 0;

        if (state.jumpY < 0 || state.jumpVel !== 0) {
            state.jumpVel += 680 * dt;
            state.jumpY += state.jumpVel * dt;
            if (state.jumpY >= 0) {
                state.jumpY = 0;
                state.jumpVel = 0;
                state.squash = 0.11;
                state.springVel += 120; // elastic rebound on landing
            }
        }
        state.squash += (0 - state.squash) * 0.16;

        const totalBounceY = baseBounce + state.jumpY;

        // Secondary bounce spring physics (lags behind vertical bounce)
        const targetSpring = -totalBounceY * 0.42;
        state.springVel += (targetSpring - state.springY) * 42 * dt;
        state.springVel *= 0.85;
        state.springY += state.springVel * dt * 14;

        const squashY = 1 - state.squash + Math.sin(state.time * 4.3) * (state.bounceEnabled ? 0.015 : 0);
        const squashX = 1 + state.squash * 0.55;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Soft 3D rim aura behind Rangiku
        const aura = ctx.createRadialGradient(
            canvas.width * 0.5,
            canvas.height * 0.46 + totalBounceY * 0.4,
            20,
            canvas.width * 0.5,
            canvas.height * 0.46,
            195
        );
        aura.addColorStop(0, 'rgba(255, 138, 178, 0.28)');
        aura.addColorStop(0.55, 'rgba(247, 160, 114, 0.1)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        drawPedestal(totalBounceY);

        // Update particles and split into behind (z < 0) vs in-front (z >= 0)
        const frontParticles = [];
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.z += pt.vz * dt;
            pt.rot += dt * 1.8;
            pt.life -= pt.decay * dt;

            if (pt.life <= 0 || pt.y > 175) {
                state.particles.splice(i, 1);
                continue;
            }
            const proj = projectPoint(pt.x, pt.y, pt.z);
            if (proj.z < 0) {
                if (pt.type === 'heart') {
                    drawHeart(proj.sx, proj.sy, pt.size * proj.scale, pt.life);
                } else {
                    drawPetal(proj.sx, proj.sy, pt.size * proj.scale, pt.rot, pt.life);
                }
            } else {
                frontParticles.push({ pt, proj });
            }
        }

        draw3DRangiku(totalBounceY, squashY, squashX, now);

        for (const { pt, proj } of frontParticles) {
            if (pt.type === 'heart') {
                drawHeart(proj.sx, proj.sy, pt.size * proj.scale, pt.life);
            } else {
                drawPetal(proj.sx, proj.sy, pt.size * proj.scale, pt.rot, pt.life);
            }
        }

        if (state.particles.filter((p) => p.type === 'petal').length < 10) {
            spawnParticles('petal', 1);
        }

        requestAnimationFrame(render);
    }

    canvas.addEventListener('pointerdown', (e) => {
        state.dragging = true;
        state.dragMoved = false;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        const rect = canvas.getBoundingClientRect();
        state.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        state.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

        if (!state.dragging) return;
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        if (Math.hypot(dx, dy) > 3) {
            state.dragMoved = true;
        }
        state.yaw = Math.max(-0.68, Math.min(0.68, state.yaw + dx * 0.01));
        state.pitch = Math.max(-0.35, Math.min(0.35, state.pitch + dy * 0.007));
        state.targetYaw = state.yaw;
        state.targetPitch = state.pitch;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
    });

    canvas.addEventListener('pointerup', (e) => {
        if (state.dragging && !state.dragMoved) {
            window.RangikuAvatar.headpat();
        }
        state.dragging = false;
        try {
            canvas.releasePointerCapture(e.pointerId);
        } catch {
            // Ignore
        }
    });

    canvas.addEventListener('pointerleave', () => {
        state.dragging = false;
        state.pointerX = 0;
        state.pointerY = 0;
    });

    window.RangikuAvatar = {
        setBounceEnabled(enabled) {
            state.bounceEnabled = Boolean(enabled);
        },
        jump() {
            if (state.jumpY === 0) {
                state.jumpVel = -250;
            }
            state.springVel -= 95;
            spawnParticles('heart', 6);
        },
        headpat() {
            state.blushUntil = performance.now() + 2400;
            if (state.jumpY === 0) {
                state.jumpVel = -170;
            }
            state.springVel -= 70;
            spawnParticles('heart', 8);
        },
        speak(durationMs = 2000) {
            state.speakingUntil = performance.now() + durationMs;
            if (state.jumpY === 0 && state.bounceEnabled) {
                state.jumpVel = -125;
            }
        },
        loveBurst() {
            state.blushUntil = performance.now() + 2600;
            spawnParticles('heart', 12);
            if (state.jumpY === 0) {
                state.jumpVel = -220;
            }
        },
        resetCamera() {
            state.targetYaw = 0.06;
            state.targetPitch = 0.03;
        }
    };

    requestAnimationFrame(render);
})();
