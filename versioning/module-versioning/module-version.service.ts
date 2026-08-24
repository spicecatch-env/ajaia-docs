export class ModuleVersionService {
  createVersion(moduleId: string) {
    return { moduleId, version: 1 };
  }
}
