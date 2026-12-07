const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../server/.env') });

const cleanup = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/virtual_icu');
        console.log('Connected to MongoDB');

        const collections = ['alerts', 'activitylogs', 'audits', 'riskpredictions', 'vitals'];
        
        for (const col of collections) {
            const count = await mongoose.connection.collection(col).countDocuments();
            await mongoose.connection.collection(col).deleteMany({});
            console.log(`Deleted ${count} documents from ${col}`);
        }

        console.log('Cleanup complete');
        process.exit(0);
    } catch (err) {
        console.error('Cleanup failed:', err);
        process.exit(1);
    }
};

cleanup();
