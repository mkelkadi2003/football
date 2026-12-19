import mongoose from "mongoose";

const globalDatabase = globalThis as typeof globalThis & {
  footballConnection?: Promise<typeof mongoose>;
};

export default async function dbConnect() {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!globalDatabase.footballConnection) {
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/football-dna";
    globalDatabase.footballConnection = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    }).catch(() => {
      globalDatabase.footballConnection = undefined;
      throw new Error("Database unavailable. Check MONGODB_URI and confirm MongoDB is running.");
    });
  }
  return globalDatabase.footballConnection;
}
