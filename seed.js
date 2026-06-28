require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const adminExists = await User.findOne({ email: 'milanbiswasmilan19@gmail.com' });
    if (adminExists) {
      console.log('Admin already exists.');
      process.exit();
    }
    const admin = new User({
      name: 'Milan Biswas',
      email: 'milanbiswasmilan19@gmail.com',
      password: 'admin123',
      role: 'admin'
    });
    await admin.save();
    console.log('✅ Admin user created: milanbiswasmilan19@gmail.com / admin123');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedAdmin();
