import { runGroupProfileUpdate } from './memory-updater.mjs';
import { fileURLToPath } from 'node:url';

export { runGroupProfileUpdate };

if (process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url) || process.argv[1].endsWith('group-profile-updater.mjs'))) {
  const [,, chatId, senderId, userMessage, assistantReply] = process.argv;
  runGroupProfileUpdate(chatId, senderId, userMessage, assistantReply)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('CLI run failed:', err);
      process.exit(1);
    });
}
