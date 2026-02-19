import { Request, Response, NextFunction } from "express";
import * as restaurantService from "./restaurant.service.js";

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    const restaurants = await restaurantService.listAll();
    res.json(restaurants);
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurant = await restaurantService.create(req.body);
    res.status(201).json(restaurant);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurant = await restaurantService.getById(req.params.id);
    res.json(restaurant);
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurant = await restaurantService.update(req.params.id, req.body);
    res.json(restaurant);
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const restaurant = await restaurantService.update(req.params.id, req.body);
    res.json(restaurant);
  } catch (err) {
    next(err);
  }
}
