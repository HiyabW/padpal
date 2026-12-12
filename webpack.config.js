// Generated using webpack-cli https://github.com/webpack/webpack-cli

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const SpeedMeasurePlugin = require("speed-measure-webpack-plugin");
const BundleAnalyzerPlugin = require('webpack-bundle-analyzer').BundleAnalyzerPlugin;
const TerserPlugin = require('terser-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const webpack = require('webpack')


const smp = new SpeedMeasurePlugin({
    outputFormat: "humanVerbose",
    loaderTopFiles: 10,
});

const isProduction = process.env.NODE_ENV == 'production';


const stylesHandler = isProduction ? MiniCssExtractPlugin.loader : 'style-loader';

const PUBLIC_URL = process.env.PUBLIC_URL || '';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3007';
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';


const config = smp.wrap({
    entry: ['./src/index.tsx'],
    resolve: {
        extensions: ['.tsx', '.ts', '.jsx', '.js']
    },
    output: {
        path: path.resolve(__dirname, 'dist'),
        // Dev server and hosted web (Vercel) need absolute publicPath so /feed loads /main.js.
        // Capacitor/file:// builds keep relative paths when PUBLIC_URL is unset.
        publicPath: PUBLIC_URL
            ? (PUBLIC_URL.endsWith('/') ? PUBLIC_URL : `${PUBLIC_URL}/`)
            : (isProduction ? './' : '/'),
        filename: '[name].js',
        chunkFilename: '[name].js',
        clean: true,
    },
    devServer: {
        open: true,
        host: 'localhost',
        port: 3000,
        historyApiFallback: true,
        static: [
            {
                directory: path.join(__dirname, 'public'),
            },
            // Serve MapLibre's worker at /maplibre-gl-worker.mjs during local webpack serve.
            {
                directory: path.join(__dirname, 'node_modules/maplibre-gl/dist'),
                publicPath: '/',
                watch: false,
            },
        ],
        client: {
            overlay: {
                errors: false,
                warnings: false,
            },
        },
        compress: true,
    },
    optimization: {
        minimize: true,
        minimizer: [new TerserPlugin()],
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: 'index.html',
        }),
        new webpack.DefinePlugin({
            // 'process.env': JSON.stringify(process.env), // Define all process.env variables
            'process.env.PUBLIC_URL': JSON.stringify(PUBLIC_URL),
            'process.env.REACT_APP_API_URL': JSON.stringify(API_URL),
            'process.env.REACT_APP_SOCKET_URL': JSON.stringify(SOCKET_URL),
        }),
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: 'public',
                    // HtmlWebpackPlugin owns dist/index.html; copying public/index.html conflicts.
                    globOptions: { ignore: ['**/index.html'] },
                },
                // MapLibre 6 resolves its worker from import.meta.url; webpack bakes that to a
                // file:// build path on Vercel, so ship the worker as a static HTTP asset.
                {
                    from: path.join(
                        __dirname,
                        'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'
                    ),
                    to: 'maplibre-gl-worker.mjs',
                },
            ]
        })

        // Add your plugins here
        // Learn more about plugins from https://webpack.js.org/configuration/plugins/
    ],
    module: {
        rules: [
            {
                test: /\.(bin|wasm|weights)$/,
                type: 'asset/resource',
                generator: {
                    filename: '[hash][ext][query]'
                }
            },
            {
                test: /\.css$/i,
                use: [stylesHandler, 'css-loader'],
            },
            {
                test: /\.(eot|svg|ttf|woff|woff2|png|jpg|gif)$/i,
                type: 'asset',
            },

            // Add your rules for custom modules here
            // Learn more about loaders from https://webpack.js.org/loaders/
            {
                test: /\.[jt]sx?$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: [
                            '@babel/preset-env',
                            ['@babel/preset-react', { runtime: 'automatic' }],
                            '@babel/preset-typescript',
                        ],
                    },
                },
            }
        ],
    },
});

module.exports = () => {
    if (isProduction) {
        config.mode = 'production';

        config.plugins.push(new MiniCssExtractPlugin());


    } else {
        config.mode = 'development';
    }
    return config;
};
