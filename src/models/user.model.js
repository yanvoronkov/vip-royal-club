// src/models/user.model.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    telegramId: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    username: {
      type: String,
      default: null,
    },
    firstName: {
      type: String,
      default: null,
    },
    lastName: {
      type: String,
      default: null,
    },
    photoUrl: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ["admin", "manager", "viewer"],
      default: "viewer",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Индексы для оптимизации запросов
userSchema.index({ telegramId: 1 });
userSchema.index({ userId: 1 });
userSchema.index({ role: 1, isActive: 1 });

// Метод для получения полного имени
userSchema.methods.getFullName = function () {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return this.firstName || this.username || `User ${this.telegramId}`;
};

// Статический метод для проверки первого пользователя
userSchema.statics.isFirstUser = async function () {
  const count = await this.countDocuments();
  return count === 0;
};

const User = mongoose.model("User", userSchema);

export default User;
