require('dotenv').config();
const store = require('./store');
store.init();
const app = require('./app');

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API Silpanchería El Valle en http://localhost:${PORT}/api  (IA: ${process.env.ANTHROPIC_API_KEY ? 'LLM + local' : 'modo local/offline'})`));
