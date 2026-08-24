export const authService = {
  async getSession() {
    return {
      userId: "user_demo",
      email: "owner@acme.test"
    };
  }
};
