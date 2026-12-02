import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull, getAccessibleTodoOrNull } from "../authorization/authorization.js";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const INVALID_DUE_DATE = "Due date must be a valid date in YYYY-MM-DD format.";

function trimmed(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseId(value) {
  const id = parseInt(value, 10);
  return Number.isNaN(id) ? null : id;
}

function serializeTodo(todo) {
  const json = todo.toJSON();

  if (json.dueDate instanceof Date) {
    json.dueDate = json.dueDate.toISOString().slice(0, 10);
  }

  return json;
}

function parseDueDate(value) {
  if (value === null || value === "") {
    return { ok: true, dueDate: null };
  }

  if (typeof value !== "string" || !DATE_ONLY.test(value)) {
    return { ok: false };
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const valid =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;

  return valid ? { ok: true, dueDate: value } : { ok: false };
}

function validateTitle(title) {
  if (!title) {
    return "Todo title is required.";
  }

  if (title.length > 255) {
    return "Todo title must be 255 characters or fewer.";
  }

  return "";
}

const exports = {};

exports.findByList = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todos = await db.todo.findAll({
      where: { listId, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });

    return res.send(todos.map(serializeTodo));
  } catch (err) {
    logger.error(`Todo fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (listId === null) {
    return res.status(400).send({ message: "List id must be a number." });
  }

  const title = trimmed(req.body?.title);
  const message = validateTitle(title);

  if (message) {
    return res.status(400).send({ message });
  }

  let dueDate = null;

  if (req.body && Object.prototype.hasOwnProperty.call(req.body, "dueDate") && req.body.dueDate != null) {
    const parsed = parseDueDate(req.body.dueDate);

    if (!parsed.ok) {
      return res.status(400).send({ message: INVALID_DUE_DATE });
    }

    dueDate = parsed.dueDate;
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todo = await db.todo.create({
      title,
      listId: list.id,
      userId: req.user.id,
      completed: false,
      dueDate,
    });

    return res.status(201).send(serializeTodo(todo));
  } catch (err) {
    logger.error(`Todo create failed: ${err.message}`);
    return res.status(500).send({ message: "Could not create todo." });
  }
};

exports.update = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (todoId === null) {
    return res.status(400).send({ message: "Todo id must be a number." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "title")) {
      const title = trimmed(req.body.title);
      const message = validateTitle(title);

      if (message) {
        return res.status(400).send({ message });
      }

      todo.title = title;
    }

    if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "completed")) {
      todo.completed = Boolean(req.body.completed);
    }

    if (Object.prototype.hasOwnProperty.call(req.body ?? {}, "dueDate")) {
      const parsed = parseDueDate(req.body.dueDate);

      if (!parsed.ok) {
        return res.status(400).send({ message: INVALID_DUE_DATE });
      }

      todo.dueDate = parsed.dueDate;
    }

    await todo.save();
    return res.send(serializeTodo(todo));
  } catch (err) {
    logger.error(`Todo update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update todo." });
  }
};

exports.remove = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (todoId === null) {
    return res.status(400).send({ message: "Todo id must be a number." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    const payload = serializeTodo(todo);
    await todo.destroy();
    return res.send(payload);
  } catch (err) {
    logger.error(`Todo delete failed: ${err.message}`);
    return res.status(500).send({ message: "Could not delete todo." });
  }
};

export default exports;
