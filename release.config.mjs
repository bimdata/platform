/**
 * @type {import('semantic-release').GlobalConfig}
 */
export default {
  preset: "conventionalcommits",
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      {
        releaseRules: [
          { tag: "PATCH", release: "patch" },
          { tag: "MINOR", release: "minor" },
          { tag: "MAJOR", release: "major" },
        ],
        parserOpts: {
          headerPattern: /^(PATCH|MINOR|MAJOR): (.*)$/,
          headerCorrespondence: ["tag", "subject"],
        },
      },
    ],
    [
      "@semantic-release/release-notes-generator",
      {
        presetConfig: {
          types: [
            { type: "major", section: "MAJOR" },
            { type: "minor", section: "MINOR" },
            { type: "patch", section: "PATCH" },
            { type: "chore", section: "chore" },
          ],
        },
      },
    ],
    "@semantic-release/changelog",
    "@semantic-release/npm",
    "@semantic-release/github",
    "@semantic-release/git",
  ],
  branches: [
    "main",
    "master",
  ],
};
