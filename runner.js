const { spawn } = require('child_process');

let botProcess = null;
let restartTimer = null;
let shuttingDown = false;
let restartScheduled = false;
let restartAttempts = 0;
let childStartedAt = 0;

function scheduleRestart(reason) {
    if (shuttingDown || restartScheduled) return;
    restartScheduled = true;

    const uptime = childStartedAt ? Date.now() - childStartedAt : 0;
    if (uptime > 60000) restartAttempts = 0;

    const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(restartAttempts, 5)));
    restartAttempts += 1;
    console.error(`[RUNNER] Bot exited (${reason || 'unknown'}). Restarting in ${delay}ms.`);

    restartTimer = setTimeout(() => {
        restartTimer = null;
        restartScheduled = false;
        startBot();
    }, delay);
}

function startBot() {
    if (shuttingDown) return;
    console.log('[RUNNER] Starting Telegram bot process...');

    try {
        botProcess = spawn(process.execPath, ['index.js'], {
            stdio: 'inherit',
            env: process.env,
            shell: false
        });

        botProcess.once('spawn', () => {
            childStartedAt = Date.now();
            console.log('[RUNNER] Telegram bot process started.');
        });

        botProcess.once('error', (error) => {
            console.error('[RUNNER] Could not start bot:', error);
            scheduleRestart(error.message);
        });

        botProcess.once('exit', (code, signal) => {
            if (shuttingDown) {
                process.exit(0);
                return;
            }
            scheduleRestart(`code=${code}, signal=${signal}`);
        });
    } catch (error) {
        console.error('[RUNNER] Spawn failure:', error);
        scheduleRestart(error.message);
    }
}

function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[RUNNER] Received ${signal}; stopping bot...`);

    if (restartTimer) clearTimeout(restartTimer);
    if (botProcess && botProcess.exitCode === null) {
        botProcess.kill('SIGTERM');
        const forceTimer = setTimeout(() => {
            if (botProcess && botProcess.exitCode === null) botProcess.kill('SIGKILL');
        }, 8000);
        if (typeof forceTimer.unref === 'function') forceTimer.unref();
    } else {
        process.exit(0);
    }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startBot();
