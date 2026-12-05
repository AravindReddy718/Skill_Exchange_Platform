
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import Skill from "../models/Skill.js";
import Post from "../models/Post.js";

dotenv.config();

const DEMO_PASSWORD = "Demo@12345";

const demoMembers = [
  {
    name: "Rahul Sharma",
    username: "demo_rahul",
    email: "demo_rahul@skillshare.test",
    bio: "Full-stack developer who enjoys helping others learn programming.",
  },
  {
    name: "Priya Reddy",
    username: "demo_priya",
    email: "demo_priya@skillshare.test",
    bio: "UI/UX enthusiast passionate about creative design.",
  },
  {
    name: "Arjun Kumar",
    username: "demo_arjun",
    email: "demo_arjun@skillshare.test",
    bio: "Python developer interested in data science and automation.",
  },
  {
    name: "Sneha Patel",
    username: "demo_sneha",
    email: "demo_sneha@skillshare.test",
    bio: "Designer exploring development and new technologies.",
  },
  {
    name: "Karthik Rao",
    username: "demo_karthik",
    email: "demo_karthik@skillshare.test",
    bio: "JavaScript developer who loves building web applications.",
  },
  {
    name: "Ananya Das",
    username: "demo_ananya",
    email: "demo_ananya@skillshare.test",
    bio: "Interested in frontend development and visual design.",
  },
  {
    name: "Vikram Singh",
    username: "demo_vikram",
    email: "demo_vikram@skillshare.test",
    bio: "Machine learning learner who enjoys sharing knowledge.",
  },
  {
    name: "Meera Nair",
    username: "demo_meera",
    email: "demo_meera@skillshare.test",
    bio: "Creative learner interested in programming and technology.",
  },
];

const postContents = [
  "Just completed my first full-stack project! Building something from scratch teaches you more than simply watching tutorials. What are you currently building?",
  "Does anyone have recommendations for improving problem-solving skills in Python? I would love to exchange learning resources.",
  "I have been exploring UI/UX design recently. Understanding user behavior before designing screens makes a huge difference.",
  "Small reminder: consistency matters more than studying for long hours once in a while. Keep building and keep learning!",
  "What is your favorite JavaScript concept? Mine is closures. They seemed confusing initially, but now I find them fascinating.",
  "Looking for someone interested in exchanging knowledge about React and frontend development.",
  "Today I learned how important database indexing is for improving query performance. Small optimizations can make a big difference.",
  "Sharing a tip: explain a concept to someone else after learning it. Teaching is one of the best ways to strengthen understanding.",
  "I am exploring machine learning and currently learning about model evaluation. What resources helped you get started?",
  "Finished redesigning a small application interface. Good design is not just about appearance; usability matters too.",
  "What is one technical skill you want to master this month? Mine is improving my problem-solving approach.",
  "Excited to connect with people who enjoy learning new technologies and building projects together!",
];

const demoEmails = demoMembers.map((member) => member.email);

async function removeDemoData() {
  // Find only accounts created by this seed script.
  const existingUsers = await User.find({
    email: { $in: demoEmails },
  }).select("_id");

  const existingUserIds = existingUsers.map((user) => user._id);

  // Delete posts belonging only to those demo accounts.
  if (existingUserIds.length > 0) {
    await Post.deleteMany({
      author: { $in: existingUserIds },
    });
  }

  // Delete only the exact demo email addresses.
  await User.deleteMany({
    email: { $in: demoEmails },
  });

  console.log("Previous demo data cleaned up.");
}

async function seedDemoData() {
  try {
    await connectDB();

    // Reset mode: clean demo data and exit.
    if (process.argv.includes("--reset")) {
      await removeDemoData();
      console.log("Demo data reset completed.");
      return;
    }

    // Fetch existing active skills. Do not create duplicate skills.
    const skills = await Skill.find({ isActive: true }).sort({ name: 1 });

    if (skills.length < 2) {
      throw new Error(
        "At least two active Skill documents are required. Add skills before running the seed script."
      );
    }

    // Clean up previous seed data before recreating it.
    await removeDemoData();

    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

    // Create reciprocal skill matches in four pairs.
    const usersToCreate = demoMembers.map((member, index) => {
      const pairIndex = Math.floor(index / 2);

      const skillA = skills[pairIndex % skills.length];
      const skillB = skills[(pairIndex + 1) % skills.length];

      const isFirstInPair = index % 2 === 0;

      const offeredSkill = isFirstInPair ? skillA : skillB;
      const wantedSkill = isFirstInPair ? skillB : skillA;

      return {
        ...member,
        password: hashedPassword,
        role: "member",
        bio: member.bio,
        profilePicture: "",
        skillsOffered: [
          {
            skill: offeredSkill._id,
            level: "advanced",
          },
        ],
        skillsWanted: [wantedSkill._id],
        availability: "Weekends",
        isVerified: true,
        isSuspended: false,
        twoFactorEnabled: false,
      };
    });

    const createdUsers = await User.insertMany(usersToCreate);

    console.log(`Created ${createdUsers.length} demo members.`);

    // Create 12 community posts with likes and comments.
    const postsToCreate = postContents.map((content, index) => {
      const authorIndex = index % createdUsers.length;

      const firstCommenter = createdUsers[
        (authorIndex + 1) % createdUsers.length
      ];

      const secondCommenter = createdUsers[
        (authorIndex + 2) % createdUsers.length
      ];

      const firstLiker = createdUsers[
        (authorIndex + 3) % createdUsers.length
      ];

      const secondLiker = createdUsers[
        (authorIndex + 4) % createdUsers.length
      ];

      return {
        author: createdUsers[authorIndex]._id,
        content,
        likes: [firstLiker._id, secondLiker._id],
        comments: [
          {
            user: firstCommenter._id,
            content: "Great insight! Thanks for sharing.",
          },
          {
            user: secondCommenter._id,
            content: "I would love to learn more about this!",
          },
        ],
      };
    });

    const createdPosts = await Post.insertMany(postsToCreate);

    console.log(`Created ${createdPosts.length} community posts.`);
    console.log("--------------------------------");
    console.log("Demo data seeded successfully!");
    console.log(`Demo login password: ${DEMO_PASSWORD}`);
    console.log("--------------------------------");
  } catch (error) {
    console.error("Seed script failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoData();
