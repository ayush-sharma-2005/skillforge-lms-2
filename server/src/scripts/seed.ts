import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'node:path'

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

import { User } from '../modules/auth/auth.model'
import { Course } from '../modules/courses/course.model'
import Lesson from '../modules/lessons/lesson.model'

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillforge_lms'
  console.log(`Connecting to MongoDB at: ${uri}`)
  await mongoose.connect(uri)

  const passwordHash = await bcrypt.hash('Password123!', 12)

  // 1. Create or update Demo Instructor
  let instructor = await User.findOne({ email: 'instructor@skillforge.com' })
  if (!instructor) {
    instructor = await User.create({
      name: 'Sarah Connor (Instructor)',
      email: 'instructor@skillforge.com',
      password: passwordHash,
      role: 'instructor',
      isEmailVerified: true,
      isActive: true,
    })
    console.log('✓ Created instructor account: instructor@skillforge.com / Password123!')
  } else {
    instructor.role = 'instructor'
    instructor.password = passwordHash
    await instructor.save()
    console.log('✓ Updated instructor account: instructor@skillforge.com / Password123!')
  }

  // 2. Create or update Demo Student
  let student = await User.findOne({ email: 'student@skillforge.com' })
  if (!student) {
    student = await User.create({
      name: 'Alex Johnson (Student)',
      email: 'student@skillforge.com',
      password: passwordHash,
      role: 'student',
      isEmailVerified: true,
      isActive: true,
    })
    console.log('✓ Created student account: student@skillforge.com / Password123!')
  } else {
    student.role = 'student'
    student.password = passwordHash
    await student.save()
    console.log('✓ Updated student account: student@skillforge.com / Password123!')
  }

  // 3. Create or update Demo Admin
  let admin = await User.findOne({ email: 'admin@skillforge.com' })
  if (!admin) {
    admin = await User.create({
      name: 'Super Admin',
      email: 'admin@skillforge.com',
      password: passwordHash,
      role: 'admin',
      isEmailVerified: true,
      isActive: true,
    })
    console.log('✓ Created admin account: admin@skillforge.com / Password123!')
  } else {
    admin.role = 'admin'
    admin.password = passwordHash
    await admin.save()
    console.log('✓ Updated admin account: admin@skillforge.com / Password123!')
  }

  // 4. Create sample course for instructor if none exists
  const existingCourse = await Course.findOne({ instructor: instructor._id })
  if (!existingCourse) {
    const course = await Course.create({
      instructor: instructor._id,
      title: 'Full-Stack TypeScript & React 19 Masterclass',
      shortDescription: 'Master modern full-stack web applications from database modeling to responsive frontend interfaces.',
      description: 'Comprehensive, project-driven course teaching TypeScript 5, React 19, Express 5, MongoDB, and modern software design patterns.',
      category: 'Web Development',
      level: 'intermediate',
      price: 49,
      isPublished: true,
      language: 'en',
      requirements: ['Basic JavaScript knowledge', 'Node.js installed on your machine'],
      learningOutcomes: [
        'Build production-ready TypeScript backends',
        'Design responsive accessible React interfaces',
        'Implement cookie-based JWT authentication',
      ],
    })

    // Add 3 sample lessons
    await Lesson.create([
      {
        course: course._id,
        title: '01. Architecture Overview & TypeScript Setup',
        description: 'Understand the project architecture, directory structure, and configuration options.',
        duration: 720,
        order: 1,
        isPublished: true,
      },
      {
        course: course._id,
        title: '02. Express 5 Controllers & Zod Validation',
        description: 'Implement type-safe request parsing and centralized error handling.',
        duration: 900,
        order: 2,
        isPublished: true,
      },
      {
        course: course._id,
        title: '03. React 19 Frontend Components & TanStack Query',
        description: 'Build responsive components with Tailwind CSS tokens and TanStack Query state hooks.',
        duration: 1200,
        order: 3,
        isPublished: true,
      },
    ])
    console.log(`✓ Created demo course "${course.title}" with 3 lessons for instructor.`)
  }

  console.log('\nSeed completed successfully!')
  await mongoose.disconnect()
}

seed().catch((err) => {
  console.error('Seed error:', err)
  process.exit(1)
})
