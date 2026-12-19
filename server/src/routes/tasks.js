const express = require('express');
const Task = require('../models/Task');
const protect = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res) => {
  const { search = '', status = 'all', priority = 'all' } = req.query;
  const query = { owner: req.user._id };

  if (search.trim()) {
    query.$or = [
      { title: { $regex: search.trim(), $options: 'i' } },
      { description: { $regex: search.trim(), $options: 'i' } },
    ];
  }
  if (priority !== 'all') {
    query.priority = priority;
  }

  const now = new Date();
  if (status === 'pending') query.completed = false;
  if (status === 'completed') query.completed = true;
  if (status === 'overdue') {
    query.completed = false;
    query.dueDate = { $lt: now };
  }
  if (status === 'upcoming') {
    query.completed = false;
    query.dueDate = { $gte: now };
  }

  const tasks = await Task.find(query).sort({ dueDate: 1, createdAt: -1 });
  res.json({ tasks });
});

router.post('/', async (req, res) => {
  const { title, description = '', priority = 'medium', dueDate } = req.body;
  if (!title?.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }
  if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) {
    return res.status(400).json({ message: 'A valid due date and time are required' });
  }
  if (!['low', 'medium', 'high'].includes(priority)) {
    return res.status(400).json({ message: 'Invalid priority' });
  }

  const task = await Task.create({
    title: title.trim(),
    description: description.trim(),
    priority,
    dueDate,
    owner: req.user._id,
  });
  res.status(201).json({ task });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json({ task });
});

router.patch('/:id', async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found' });

  const allowed = ['title', 'description', 'priority', 'dueDate', 'completed'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) task[key] = req.body[key];
  }

  if (!task.title?.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }
  if (!['low', 'medium', 'high'].includes(task.priority)) {
    return res.status(400).json({ message: 'Invalid priority' });
  }
  if (typeof task.completed !== 'boolean') {
    return res.status(400).json({ message: 'Completed must be true or false' });
  }
  if (Number.isNaN(new Date(task.dueDate).getTime())) {
    return res.status(400).json({ message: 'A valid due date and time are required' });
  }
  await task.save();
  res.json({ task });
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json({ message: 'Task deleted successfully' });
});

module.exports = router;
