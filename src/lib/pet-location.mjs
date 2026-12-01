/** Reviewed mapping requires both the imported pet ID and exact catalog name. */
export function petLocation(pet,references){return references.find(r=>r.petId===pet.id&&r.petName===pet.name)??null;}
