//#region web/src/lib/utils.ts 
/**
 * This file provides utility functions for managing CSS classes.
 * The `cn` function combines multiple class names into a single string,
 * while also merging Tailwind CSS classes to avoid conflicts.
 */
//#endregion
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
