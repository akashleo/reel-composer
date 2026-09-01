import { readFile, writeFile } from "node:fs/promises";
import { Project, ProjectSchema } from "@reel-composer/shared-types";

/**
 * Serializes a project to a JSON string.
 * @pure
 */
export function serializeProject(project: Project): string {
  return JSON.stringify(project, null, 2);
}

/**
 * Deserializes and validates a project from a JSON string.
 * @pure
 * @throws Error if the JSON is invalid or does not match the project schema.
 */
export function deserializeProject(json: string): Project {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error(
      `Failed to parse project JSON: ${error instanceof Error ? error.message : "unknown error"}`
    );
  }

  const result = ProjectSchema.safeParse(parsed);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid project data: ${issues}`);
  }

  return result.data;
}

/**
 * Saves a project to a file as JSON.
 */
export async function saveProjectToFile(
  project: Project,
  filePath: string
): Promise<void> {
  const json = serializeProject(project);
  await writeFile(filePath, json, "utf-8");
}

/**
 * Loads and validates a project from a JSON file.
 */
export async function loadProjectFromFile(filePath: string): Promise<Project> {
  const json = await readFile(filePath, "utf-8");
  return deserializeProject(json);
}
