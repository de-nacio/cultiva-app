const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// Watch the monorepo root so shared packages (e.g. @cultiva/types) are resolved
config.watchFolders = [workspaceRoot]

// Resolve modules from: 1) project node_modules, 2) workspace root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]

// Ensure Metro uses the mobile app as the project root (not the monorepo root)
config.projectRoot = projectRoot

module.exports = config
