import { createGameServer } from './gameServer.js';

const PORT = process.env.PORT || 3001;
const { httpServer } = createGameServer({ corsOrigin: process.env.CORS_ORIGIN || '*' });

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
