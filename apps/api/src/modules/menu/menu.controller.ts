import { Request, Response, NextFunction } from "express";
import * as menuService from "./menu.service.js";

export async function getMenu(req: Request, res: Response, next: NextFunction) {
  try {
    const menu = await menuService.getMenuByRestaurant(req.params.restaurantId);
    res.json(menu);
  } catch (err) {
    next(err);
  }
}

export async function uploadMenu(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await menuService.extractMenuFromUpload(
      req.params.restaurantId,
      req.body
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const category = await menuService.createCategory(
      req.params.restaurantId,
      req.body
    );
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const category = await menuService.updateCategory(req.params.id, req.body);
    res.json(category);
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    await menuService.deleteCategory(req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function createItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await menuService.createItem(req.body);
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await menuService.updateItem(req.params.id, req.body);
    res.json(item);
  } catch (err) {
    next(err);
  }
}

export async function toggleAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await menuService.toggleItemAvailability(req.params.id);
    res.json(item);
  } catch (err) {
    next(err);
  }
}

export async function deleteItem(req: Request, res: Response, next: NextFunction) {
  try {
    await menuService.deleteItem(req.params.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
