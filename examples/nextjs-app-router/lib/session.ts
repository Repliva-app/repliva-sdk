/**
 * Stands in for your own authentication. Return null to see the widget as an
 * anonymous visitor.
 */
export async function getCurrentUser() {
  return {
    id: "user_123",
    name: "Ada Lovelace",
    email: "ada@example.com",
  };
}
