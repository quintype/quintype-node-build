const webpack = require("webpack");
const process = require("process");
const fs = require("fs");
const path = require("path");

const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const { WebpackManifestPlugin } = require("webpack-manifest-plugin");

exports.webpackConfig = function webpackConfig(
  publisherName,
  currentDirectory,
  opts = {}
) {
  const PUBLIC_PATH = `/${publisherName}/assets/`;
  const OUTPUT_DIRECTORY = currentDirectory + `/public/${PUBLIC_PATH}`;

  const BABEL_PRESET = {
    loader: "babel-loader",
    options: {
      // this is to ensure any existing babelrc configs in any file relative paths are ignored
      babelrc: false,
      // this path needs to be relative to this file and not PWD
      configFile: path.resolve(__dirname, "./config/babel.js")
    }
  };

  const config =
    process.env.NODE_ENV === "production"
      ? {
          outputFileName: suffix => `[name]-[hash:20].${suffix}`,
          assetFileName: "[name]-[hash:20][ext]",
          sassLoader: [
            MiniCssExtractPlugin.loader,
            {
              loader: "css-loader",
              options: {
                esModule: false
              }
            },
            {
              loader: "sass-loader",
              options: {
                implementation: require("sass")
              }
            }
          ],
          cssModuleLoader: [
            {
              loader: MiniCssExtractPlugin.loader,
              options: {
                esModule: false
              }
            },
            {
              loader: "css-loader",
              options: {
                modules: true,
                esModule: true,
                importLoaders: 1,
                localIdentName: "[name]__[local]__[hash:base64:5]",
              }
            },
            {
              loader: "postcss-loader",
              options: {
                sourceMap: true,
                postcssOptions: {
                }
              }
            }
          ],
          cssFile: `[name]-[contenthash:20].css`,
          compressCSSPlugins: [new CssMinimizerPlugin()],
          outputPublicPath: PUBLIC_PATH,
          sourceMapType: "source-map"
        }
      : {
          outputFileName: suffix => `[name].${suffix}`,
          assetFileName: "[name][ext]",
          sassLoader: [
            MiniCssExtractPlugin.loader,
            {
              loader: "css-loader",
              options: { sourceMap: true, esModule: false }
            },
            {
              loader: "sass-loader",
              options: { sourceMap: true, implementation: require("sass") }
            }
          ],
          cssModuleLoader: [
            { loader: "style-loader" },
            {
              loader: "css-loader",
              options: {
                sourceMap: true,
                modules: true,
                esModule: true,
                importLoaders: 1,
                localIdentName: "[name]__[local]__[hash:base64:5]",
              }
            },
            {
              loader: "postcss-loader",
              options: {
                sourceMap: true,
                postcssOptions: {
                }
              }
            }
          ],
          cssFile: `[name].css`,
          compressCSSPlugins: [],
          outputPublicPath: "http://localhost:8080" + PUBLIC_PATH,
          sourceMapType: "eval-source-map"
        };

  const entryFiles = Object.assign(
    {
      app: "./app/client/app.js",
      serviceWorkerHelper: "./app/client/serviceWorkerHelper.sjs"
    },
    opts.entryFiles
  );

  if (fs.existsSync("./app/client/polyfill.js")) {
    entryFiles["polyfill"] = "./app/client/polyfill.js";
  }

  return {
    entry: entryFiles,
    mode: process.env.NODE_ENV === "production" ? "production" : "development",
    output: {
      path: OUTPUT_DIRECTORY,
      filename: config.outputFileName("js"),
      publicPath: config.outputPublicPath
    },
    module: {
      rules: [
        { test: /\.jsx?$/, exclude: /node_modules/, use: BABEL_PRESET },
        {
          test: /\.jsx?$/,
          include: /node_modules\/@quintype\/framework/,
          use: BABEL_PRESET
        },
        {
          test: /\.jsx?$/,
          include: /node_modules\/@quintype\/components\/store/,
          use: BABEL_PRESET
        },
        { test: /\.(sass|scss)$/, use: config.sassLoader },
        { test: /\.module.css$/, use: config.cssModuleLoader },
        { test: /\.m.css$/, use: config.cssModuleLoader },
        {
          test: /\.(jpe?g|gif|png|svg|woff|woff2|eot|ttf|wav|mp3|ico|mp4)$/,
          type: "asset/resource",
          generator: {
            filename: config.assetFileName
          }
        }
      ]
    },
    plugins: [
      new webpack.EnvironmentPlugin({ NODE_ENV: "development" }),
      new MiniCssExtractPlugin({ filename: config.cssFile, ignoreOrder: true }),
      new WebpackManifestPlugin({
        map(asset) {
          return Object.assign(asset, {
            path: asset.path.replace(config.outputPublicPath, PUBLIC_PATH)
          });
        },
        fileName: "../../../asset-manifest.json",
        publicPath: PUBLIC_PATH,
        writeToFileEmit: true
      })
    ].concat(config.compressCSSPlugins),

    devServer: {
      headers: { "Access-Control-Allow-Origin": "*" }
    },
    devtool: config.sourceMapType
  };
};
