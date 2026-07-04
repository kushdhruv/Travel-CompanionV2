import { runProfileUpdate } from './memory-updater.mjs';
import { fileURLToPath } from 'node:url';

export { runProfileUpdate };

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.argv[1].endsWith('profile-updater.mjs'))) {
  const [,, senderId, chatId, userMessage, assistantReply] = process.argv;
  runProfileUpdate(senderId, chatId, userMessage, assistantReply)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('CLI run failed:', err);
      process.exit(1);
    });
}
