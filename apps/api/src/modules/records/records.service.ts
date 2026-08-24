import { Injectable } from "@nestjs/common";

@Injectable()
export class RecordsService {
  list(moduleId: string) {
    return [{ id: "rec_1", moduleId, values: { company: "Acme", stage: "Qualified" } }];
  }
}
