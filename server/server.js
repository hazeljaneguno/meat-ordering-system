import 'dotenv/config';
import app from './app.js';
import {connectDatabase} from './config/database.js';
await connectDatabase();
app.listen(process.env.PORT||5000,'0.0.0.0');
