/* MIT License

Copyright (c) 2026 Brindle contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* ws license
Copyright (c) 2011 Einar Otto Stangvik <einaros@gmail.com>
Copyright (c) 2013 Arnout Kazemier and contributors
Copyright (c) 2016 Luigi Pinca and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/
import {createRequire as _brinRequire} from "node:module";const require=_brinRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (false) {
      try {
        const bufferUtil = null;
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response2) {
        if (response2.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response2[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (false) {
      try {
        const isValidUTF8 = null;
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash: createHash2 } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade2 = res.headers.upgrade;
        if (upgrade2 === void 0 || upgrade2.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open2() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open2() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http = __require("http");
    var { Duplex } = __require("stream");
    var { createHash: createHash2 } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body2 = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body2.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body2);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade2 = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade2 === void 0 || upgrade2.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// runtime/host.mjs
import { isMainThread, workerData as workerData2 } from "node:worker_threads";

// runtime/value.mjs
var Failure = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
function fail(code, message) {
  throw new Failure(code, message);
}
function fieldsOf(defs, t) {
  const [name, ...args] = Array.isArray(t) ? t : [t];
  if (!Object.hasOwn(defs, name)) throw new TypeError("invalid type descriptor");
  return defs[name](...args);
}
function validate(defs, t, value, path, level) {
  if (level > 64) fail("invalid", "JSON nesting exceeds 64");
  if (t === "Text") {
    if (typeof value === "string" && value.isWellFormed()) return;
  } else if (t === "Int") {
    if (Number.isSafeInteger(value)) return;
  } else if (t === "Bool") {
    if (typeof value === "boolean") return;
  } else if (t[0] === "List") {
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) validate(defs, t[1], value[i], path + "[" + i + "]", level + 1);
      return;
    }
  } else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const fields = fieldsOf(defs, t);
    for (const [name, type] of fields) {
      if (!Object.hasOwn(value, name)) fail("invalid", path + "." + name + " is required");
      validate(defs, type, value[name], path + "." + name, level + 1);
    }
    if (Object.keys(value).length !== fields.length) fail("invalid", path + " has unknown fields");
    return;
  }
  fail("invalid", path + " must be " + (Array.isArray(t) ? t[0] : t));
}
function schema(defs, t, depth = 0) {
  if (depth > 64) fail("invalid", "JSON nesting exceeds 64");
  if (t === "Text") return { type: "string" };
  if (t === "Int") return { type: "integer", minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER };
  if (t === "Bool") return { type: "boolean" };
  if (t[0] === "List") return { type: "array", items: schema(defs, t[1], depth + 1) };
  const fields = fieldsOf(defs, t);
  const properties = Object.fromEntries(fields.map(([k, v]) => [k, schema(defs, v, depth + 1)]));
  return { type: "object", additionalProperties: false, properties, required: Object.keys(properties) };
}
function checkLiterals(s) {
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      const start = i++;
      let escaped = false;
      for (; i < s.length && s[i] !== '"'; i++) {
        if (s[i] === "\\") {
          escaped = true;
          i++;
        }
      }
      let j = i + 1;
      while (j < s.length && s.charCodeAt(j) <= 32) j++;
      if (s[j] === ":") {
        const key = escaped ? JSON.parse(s.slice(start, i + 1)) : s.slice(start + 1, i);
        const names = stack[stack.length - 1];
        if (names.has(key)) fail("invalid", "Duplicate JSON field");
        names.add(key);
      }
    } else if (c === "{" || c === "[") {
      stack.push(c === "{" ? /* @__PURE__ */ new Set() : null);
      if (stack.length > 64) fail("invalid", "JSON nesting exceeds 64");
    } else if (c === "}" || c === "]") {
      stack.pop();
    } else if (c >= "0" && c <= "9") {
      while (s[i + 1] >= "0" && s[i + 1] <= "9") i++;
      if (s[i + 1] === "." || s[i + 1] === "e" || s[i + 1] === "E")
        fail("invalid", "Expected a decimal integer literal");
    }
  }
}
function codecs(defs) {
  return {
    "core.encode": (_ty, v) => JSON.stringify(v),
    "core.decode": (ty, s) => {
      let value;
      try {
        value = JSON.parse(s);
        checkLiterals(s);
      } catch (e) {
        if (e instanceof Failure) throw e;
        fail("invalid", "Invalid JSON");
      }
      validate(defs, ty, value, "$", 0);
      return value;
    },
    "core.schema": (t) => JSON.stringify(schema(defs, t))
  };
}

// runtime/core.mjs
import { setTimeout as delay } from "node:timers/promises";
var Channel = class {
  constructor(capacity) {
    if (capacity < 1 || capacity > 65536) fail("range", "Channel capacity must be 1..65536");
    this.capacity = capacity;
    this.values = [];
    this.readers = [];
    this.writers = [];
    this.closed = false;
  }
  async send(value) {
    if (this.closed) fail("closed", "Channel is closed");
    if (this.readers.length) {
      this.readers.shift().resolve(value);
      return;
    }
    if (this.values.length < this.capacity) {
      this.values.push(value);
      return;
    }
    if (this.writers.length >= 4096) fail("busy", "Too many channel writers");
    return new Promise((resolve2, reject) => this.writers.push({ value, resolve: resolve2, reject }));
  }
  async receive() {
    if (this.values.length) {
      const item = this.values.shift();
      if (this.writers.length) {
        const writer = this.writers.shift();
        this.values.push(writer.value);
        writer.resolve();
      }
      return item;
    }
    if (this.closed) fail("closed", "Channel is closed");
    if (this.readers.length >= 4096) fail("busy", "Too many channel readers");
    return new Promise((resolve2, reject) => this.readers.push({ resolve: resolve2, reject }));
  }
  close() {
    this.closed = true;
    for (const waiter of [...this.readers, ...this.writers]) waiter.reject(new Failure("closed", "Channel is closed"));
    this.writers.length = this.readers.length = 0;
  }
};
async function runTests(tests) {
  const results = [];
  for (const [name, fn] of tests) {
    try {
      await fn();
      results.push({ name, ok: true });
    } catch (err) {
      results.push({ name, ok: false, code: err.code ?? "trap", message: err.message, stack: err.stack });
    }
  }
  const passed = results.filter((r) => r.ok).length;
  const ok = passed === results.length && passed > 0;
  process.stdout.write(JSON.stringify({ kind: "tests", ok, passed, total: results.length, results }) + "\n");
  if (!ok) process.exitCode = 1;
}
function core(defs) {
  return {
    ...codecs(defs),
    int(n) {
      const value = Math.trunc(n);
      if (!Number.isSafeInteger(value)) throw new RangeError("Int overflow or division by zero");
      return value;
    },
    failure: (e) => new Failure(e.code, e.message),
    caught(e) {
      if (!(e instanceof Failure)) throw e;
      return { code: e.code, message: e.message };
    },
    assert(ok, location) {
      if (!ok) throw new Error("assertion failed at " + location);
    },
    async all(tasks) {
      const settled = await Promise.allSettled(tasks.map((run2) => run2()));
      const bad = settled.find((item) => item.status === "rejected");
      if (bad) throw bad.reason;
      return settled.map((item) => item.value);
    },
    tests: runTests,
    "core.print": (s) => {
      process.stdout.write(s + "\n");
    },
    "core.show": String,
    "core.parse_int": (s) => {
      if (!/^-?(0|[1-9][0-9]*)$/.test(s) || !Number.isSafeInteger(Number(s)))
        fail("invalid", "Expected a decimal integer");
      return Number(s);
    },
    "core.length": (s) => [...s].length,
    "core.bytes": (s) => Buffer.byteLength(s),
    "core.trim": (s) => s.trim(),
    "core.lower": (s) => s.toLowerCase(),
    "core.upper": (s) => s.toUpperCase(),
    "core.starts": (s, part) => s.startsWith(part),
    "core.ends": (s, part) => s.endsWith(part),
    "core.contains": (s, part) => s.includes(part),
    "core.split": (s, separator) => separator ? s.split(separator) : [...s],
    "core.join": (parts, separator) => parts.join(separator),
    "core.slice": (s, start, end) => {
      const chars = [...s];
      if (start < 0 || end < start || end > chars.length) fail("range", "Invalid slice");
      return chars.slice(start, end).join("");
    },
    "core.size": (_, xs) => xs.length,
    "core.at": (_, xs, i) => {
      if (i < 0 || i >= xs.length) fail("range", "List index out of bounds");
      return xs[i];
    },
    "core.append": (_, xs, value) => [...xs, value],
    "core.concat": (_, xs, ys) => xs.concat(ys),
    "core.builder": () => [],
    "core.push": (_, items, value) => {
      items.push(value);
    },
    "core.snapshot": (_, items) => items.slice(),
    "core.table": () => /* @__PURE__ */ new Map(),
    "core.put": (_, m, k, v) => {
      m.set(k, v);
    },
    "core.remove": (_, m, k) => {
      m.delete(k);
    },
    "core.has": (_, m, k) => m.has(k),
    "core.lookup": (_, m, k) => {
      if (!m.has(k)) fail("missing", "Key not found");
      return m.get(k);
    },
    "core.keys": (_, m) => [...m.keys()],
    "core.count": (_, m) => m.size,
    "core.now_ms": Date.now,
    "core.sleep": async (ms) => {
      if (ms < 0 || ms > 2147483647) fail("range", "Invalid timeout");
      await delay(ms);
    },
    "core.channel": (_, capacity) => new Channel(capacity),
    "core.send": (_, ch, value) => ch.send(value),
    "core.receive": (_, ch) => ch.receive(),
    "core.close": (_, ch) => ch.close()
  };
}

// runtime/runner.mjs
async function run(program, host) {
  try {
    await program(host);
  } catch (err) {
    process.stderr.write(JSON.stringify({
      kind: "runtime",
      code: err instanceof Failure ? err.code : "trap",
      message: err.message,
      ...process.env.BRIN_DEBUG === "1" ? { stack: err.stack } : {}
    }) + "\n");
    process.exitCode = 1;
  }
}

// runtime/transport.mjs
import { createServer, ServerResponse, validateHeaderName, validateHeaderValue } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// runtime/transport.mjs
var MAX_BODY = 1024 * 1024;
var MAX_FRAME = 65536;
var fatalUTF8 = new TextDecoder("utf-8", { fatal: true });
var singleHeaders = /* @__PURE__ */ new Set(["authorization", "content-type", "host", "origin", "content-encoding"]);
var prohibited = /* @__PURE__ */ new Set(["connection", "content-length", "transfer-encoding", "upgrade", "keep-alive", "trailer", "te", "proxy-connection"]);
function decodePart(raw) {
  let text;
  try {
    text = decodeURIComponent(raw);
  } catch {
    fail("invalid", "Invalid URL encoding");
  }
  if (/[\x00-\x1f\x7f]/.test(text)) fail("invalid", "Control character in URL");
  return text;
}
function requestHead(req, upgrade2) {
  const raw = req.url ?? "";
  if (raw.length > 8192 || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("#") || /[^\x21-\x7e]/.test(raw))
    fail("invalid", "Invalid request target");
  const q = raw.indexOf("?");
  const path = q < 0 ? raw : raw.slice(0, q);
  const query = /* @__PURE__ */ new Map();
  if (path.length < raw.length) {
    for (const part of raw.slice(q + 1).replaceAll("+", " ").split("&")) {
      if (!part) continue;
      const split = part.indexOf("=");
      const k = decodePart(split < 0 ? part : part.slice(0, split));
      const v = split < 0 ? "" : decodePart(part.slice(split + 1));
      if (query.size >= 128 || query.has(k)) fail("invalid", "Ambiguous query");
      query.set(k, v);
    }
  }
  const headers = /* @__PURE__ */ new Map();
  const rawHeaders = req.rawHeaders;
  if (rawHeaders.length > 256) fail("invalid", "Too many headers");
  for (let i = 0; i < rawHeaders.length; i += 2) {
    const name = rawHeaders[i].toLowerCase();
    const value = rawHeaders[i + 1];
    if (!headers.has(name)) headers.set(name, value);
    else if (singleHeaders.has(name)) fail("invalid", "Ambiguous header");
    else headers.set(name, headers.get(name) + ", " + value);
  }
  const id = randomUUID();
  return { method: req.method, path, headers, query, upgrade: upgrade2, id };
}
async function body(x, limit) {
  if (limit < 0 || limit > MAX_BODY || x.consumed || x.upgrade) fail("invalid", "Cannot read request body");
  x.consumed = true;
  const req = x.req;
  if (Number(req.headers["content-length"] || 0) > limit) {
    req.resume();
    fail("too_large", "Request too large");
  }
  const chunks = [];
  let length = 0;
  try {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > limit) {
        req.resume();
        fail("too_large", "Request too large");
      }
      chunks.push(chunk);
    }
    return fatalUTF8.decode(Buffer.concat(chunks, length));
  } catch (e) {
    if (e instanceof Failure) throw e;
    fail("invalid", "Invalid UTF-8 body or interrupted request");
  }
}
function response(x) {
  if (!x.res) {
    const res = new ServerResponse(x.req);
    res.assignSocket(x.socket);
    res.on("finish", () => x.socket.end());
    res.on("error", () => x.socket.destroy());
    x.res = res;
  }
  return x.res;
}
function begin(x, status, headers) {
  if (x.sent || status < 200 || status > 599) fail("state", "Response cannot start");
  try {
    const safe = /* @__PURE__ */ Object.create(null);
    for (const [k, v] of headers) {
      validateHeaderName(k);
      validateHeaderValue(k, v);
      if (prohibited.has(k.toLowerCase())) fail("invalid", "Transport header is reserved");
      safe[k.toLowerCase()] = v;
    }
    const res = response(x);
    res.writeHead(status, safe);
    x.sent = true;
  } catch (e) {
    if (e instanceof Failure) throw e;
    fail("state", "Invalid response headers");
  }
}
async function write(x, text) {
  const res = x.res;
  if (!x.sent || x.ws || !res || res.writableEnded || res.destroyed) fail("closed", "Closed response");
  try {
    if (!res.write(text)) {
      const control = new AbortController();
      const close = () => control.abort();
      res.once("close", close);
      try {
        await once(res, "drain", { signal: control.signal });
      } finally {
        res.off("close", close);
      }
    }
  } catch {
    fail("closed", "Response write failed");
  }
}
function socketState(ws) {
  const s = { ws, messages: [], closed: false, waiting: null };
  const finish = () => {
    s.closed = true;
    if (s.waiting) s.waiting.reject(new Failure("closed", "Socket closed"));
    s.waiting = null;
  };
  ws.on("close", finish);
  ws.on("error", finish);
  ws.on("message", (data, binary) => {
    if (binary) {
      ws.close(1003, "Text frames only");
      return;
    }
    if (s.messages.length >= 32) {
      ws.close(1008, "Queue limit");
      return;
    }
    if (s.waiting) {
      const waiter = s.waiting;
      s.waiting = null;
      waiter.resolve(data.toString("utf8"));
    } else s.messages.push(data.toString("utf8"));
  });
  return s;
}
async function upgrade(x) {
  if (x.sent || !x.upgrade) fail("invalid", "Expected WebSocket upgrade");
  const { req, socket, pending } = x;
  const origin = req.headers.origin;
  if (origin && origin !== "http://" + req.headers.host && origin !== "https://" + req.headers.host)
    fail("forbidden", "Invalid WebSocket origin");
  x.sent = true;
  return new Promise((resolve2, reject) => {
    const closed = () => reject(new Failure("closed", "Upgrade failed"));
    socket.once("close", closed);
    try {
      x.server.handleUpgrade(req, socket, pending, (ws) => {
        socket.off("close", closed);
        x.ws = socketState(ws);
        resolve2(x.ws);
      });
    } catch {
      socket.destroy();
      closed();
    }
  });
}
async function listen(port, handler) {
  if (port < 0 || port > 65535) fail("range", "Port must be 0..65535");
  const host = process.env.BRIN_HOST || "127.0.0.1";
  const server = createServer({
    maxHeaderSize: 16384,
    requestTimeout: 15e3,
    headersTimeout: 1e4,
    keepAliveTimeout: 5e3,
    connectionsCheckingInterval: 1e3,
    requireHostHeader: true
  });
  server.maxRequestsPerSocket = 1e3;
  server.maxConnections = 1024;
  server.setTimeout(3e4);
  const sockets = new import_websocket_server.default({ noServer: true, perMessageDeflate: false, maxPayload: MAX_FRAME });
  let active = 0;
  async function dispatch(req, res, socket, pending) {
    const x = { req, res, socket, pending, server: sockets, upgrade: !res, sent: false };
    socket.on("error", ignoreSocketError);
    res?.on("error", ignoreSocketError);
    active++;
    try {
      if (active > 256) fail("busy", "Too many requests");
      x.info = requestHead(req, x.upgrade);
      await handler(x);
      if (!x.sent) fail("state", "Handler did not respond");
    } catch (err) {
      if (!x.sent && !socket.destroyed) {
        const status = err.code === "invalid" ? 400 : err.code === "busy" ? 503 : 500;
        const r = response(x);
        r.writeHead(status, {
          "content-type": "application/json",
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
          connection: "close"
        });
        r.end(JSON.stringify({ error: status === 400 ? "bad_request" : status === 503 ? "busy" : "internal" }));
      } else if (x.ws) x.ws.ws.close(1011);
      else if (!res?.writableEnded) socket.destroy();
      if (process.env.BRIN_DEBUG === "1") process.stderr.write(JSON.stringify({ kind: "dispatch_error", stack: err.stack }) + "\n");
    } finally {
      active--;
      socket.off("error", ignoreSocketError);
      if (x.ws?.ws.readyState === import_websocket.default.OPEN) x.ws.ws.close(1e3);
      if (x.res && !x.res.writableEnded && !x.res.destroyed) x.res.end();
    }
  }
  function ignoreSocketError() {
  }
  server.on("request", (req, res) => {
    void dispatch(req, res, req.socket);
  });
  server.on("upgrade", (req, sock, head) => {
    void dispatch(req, null, sock, head);
  });
  try {
    server.listen({ host, port });
    await once(server, "listening");
  } catch {
    fail("listen", "Cannot bind HTTP server");
  }
  process.stderr.write(JSON.stringify({ kind: "listening", host, port: server.address().port }) + "\n");
  await new Promise((resolve2) => {
    let stopping = false;
    const shutdown = () => {
      if (stopping) return;
      stopping = true;
      for (const client of sockets.clients) client.close(1001);
      const timer = setTimeout(() => {
        for (const client of sockets.clients) client.terminate();
        server.closeAllConnections();
      }, 2500);
      timer.unref();
      server.close(() => {
        clearTimeout(timer);
        process.off("SIGINT", shutdown);
        process.off("SIGTERM", shutdown);
        resolve2();
      });
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  });
}
var transport = {
  "io.listen": listen,
  "io.head": (x) => x.info,
  "io.read_body": body,
  "io.started": (x) => x.sent,
  "io.respond": (x, status, headers, data) => {
    begin(x, status, headers);
    try {
      x.res.end(status === 204 ? void 0 : data);
    } catch {
      fail("closed", "Response write failed");
    }
  },
  "io.begin": begin,
  "io.write": write,
  "io.end": (x) => {
    if (!x.sent || !x.res || x.res.writableEnded) fail("state", "Invalid response state");
    x.res.end();
  },
  "io.decode_part": decodePart,
  "io.encode_part": encodeURIComponent,
  "io.upgrade": upgrade,
  "io.read_frame": async (s) => {
    if (s.messages.length) return s.messages.shift();
    if (s.closed) fail("closed", "Socket closed");
    if (s.waiting) fail("busy", "A reader is already waiting");
    return new Promise((resolve2, reject) => {
      s.waiting = { resolve: resolve2, reject };
    });
  },
  "io.write_frame": async (s, text) => {
    if (s.ws.readyState !== import_websocket.default.OPEN) fail("closed", "Socket closed");
    if (Buffer.byteLength(text) > MAX_FRAME || s.ws.bufferedAmount > MAX_FRAME * 4) fail("too_large", "Frame limit reached");
    return new Promise((resolve2, reject) => {
      s.ws.send(text, (error) => error ? reject(new Failure("closed", "Socket write failed")) : resolve2());
    });
  },
  "io.close_socket": (s) => {
    s.ws.close(1e3);
  }
};

// runtime/storage.mjs
import { Worker, parentPort, workerData } from "node:worker_threads";
import { constants } from "node:fs";
import { mkdir, open, rename, unlink, lstat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash, randomUUID as randomUUID2, timingSafeEqual } from "node:crypto";
var fileLimit = 1024 * 1024;
var roots = {
  files: resolve(process.env.BRIN_FILES || ".brindle/files"),
  data: resolve(process.env.BRIN_DATA || ".brindle/data")
};
async function safePath(root, name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,126}$/.test(name)) fail("invalid", "Invalid file name");
  try {
    await mkdir(root, { recursive: true, mode: 448 });
    if (!(await lstat(root)).isDirectory()) fail("io", "Expected a directory");
  } catch {
    fail("io", "Storage directory unavailable");
  }
  return join(root, name);
}
async function readFile(name) {
  const path = await safePath(roots.files, name);
  let file;
  try {
    file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = await file.stat();
    if (!stat.isFile() || stat.nlink !== 1) fail("invalid", "Not an ordinary file");
    if (stat.size > fileLimit) fail("too_large", "File limit exceeded");
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < stat.size) {
      const result = await file.read(bytes, offset, stat.size - offset);
      if (!result.bytesRead) break;
      offset += result.bytesRead;
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset));
  } catch (e) {
    if (e instanceof Failure) throw e;
    if (e.code === "ENOENT") fail("missing", "File not found");
    fail("io", "Cannot read text file");
  } finally {
    await file?.close().catch(() => {
    });
  }
}
async function writeFile(name, data) {
  if (Buffer.byteLength(data) > fileLimit) fail("too_large", "File limit exceeded");
  const target = await safePath(roots.files, name);
  const temp = join(roots.files, "." + randomUUID2());
  let file;
  try {
    file = await open(temp, "wx", 384);
    await file.writeFile(data, "utf8");
    await file.sync();
    await file.close();
    await rename(temp, target);
  } catch {
    if (file) {
      await file.close().catch(() => {
      });
      await unlink(temp).catch(() => {
      });
    }
    fail("io", "Cannot save text file");
  }
}
async function databaseWorker() {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(workerData.path, {
    allowExtension: false,
    enableForeignKeyConstraints: true,
    enableDoubleQuotedStringLiterals: false,
    timeout: 3e3
  });
  db.exec("PRAGMA trusted_schema = OFF; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL");
  parentPort.on("message", ({ id, op, sql, args }) => {
    try {
      let value;
      switch (op) {
        case "close":
          db.close();
          break;
        case "script":
          db.exec(sql);
          break;
        case "run":
          value = db.prepare(sql).run(...args).changes;
          break;
        case "rows": {
          const rows = [];
          let total = 0;
          for (const row of db.prepare(sql).iterate(...args)) {
            const json = JSON.stringify(row);
            total += Buffer.byteLength(json) + 1;
            if (rows.length >= 1e4 || total > 4 * fileLimit) throw new RangeError("query result limit");
            rows.push(json);
          }
          value = "[" + rows.join(",") + "]";
          break;
        }
        default:
          throw Error("Unsupported request");
      }
      parentPort.postMessage({ id, value });
      if (op === "close") parentPort.close();
    } catch (err) {
      const constraint = (err.errcode & 255) === 19;
      const busy = (err.errcode & 255) === 5 || (err.errcode & 255) === 6;
      parentPort.postMessage({ id, error: constraint ? "conflict" : busy ? "busy" : "database" });
    }
  });
  parentPort.postMessage({ id: 0 });
}
var connections = /* @__PURE__ */ new Set();
var Connection = class {
  constructor(path) {
    this.worker = new Worker(new URL(import.meta.url), { workerData: { brindleSql: true, path } });
    this.pending = /* @__PURE__ */ new Map();
    this.id = 0;
    this.closed = false;
    this.ready = new Promise((resolve2, reject) => this.pending.set(0, { resolve: resolve2, reject }));
    this.worker.on("message", ({ id, value, error }) => {
      const item = this.pending.get(id);
      if (!item) return;
      this.pending.delete(id);
      if (error) item.reject(new Failure(error, "Database operation failed"));
      else item.resolve(value);
    });
    const stop = () => {
      this.closed = true;
      connections.delete(this);
      for (const p of this.pending.values()) p.reject(new Failure("database", "Connection closed"));
      this.pending.clear();
    };
    this.worker.on("error", stop);
    this.worker.on("exit", stop);
    connections.add(this);
  }
  async request(op, sql = "", args = []) {
    if (this.closed) fail("closed", "Closed database");
    if (this.pending.size >= 256) fail("busy", "Too many queued queries");
    const id = ++this.id;
    if (op === "close") this.closed = true;
    return new Promise((resolve2, reject) => {
      this.pending.set(id, { resolve: resolve2, reject });
      this.worker.postMessage({ id, op, sql, args });
    });
  }
};
async function openDb(name) {
  const path = name === ":memory:" ? name : await safePath(roots.data, name);
  if (path !== ":memory:") {
    try {
      const f = await lstat(path);
      if (!f.isFile() || f.nlink !== 1) fail("database", "Invalid database path");
    } catch (err) {
      if (err.code !== "ENOENT") fail("database", "Database unavailable");
    }
  }
  if (connections.size >= 16) fail("busy", "Too many database connections");
  const conn = new Connection(path);
  await conn.ready;
  return conn;
}
async function disposeDatabases() {
  await Promise.allSettled([...connections].map((c) => c.worker.terminate()));
}
function hash(s) {
  return createHash("sha256").update(s).digest();
}
var storage = {
  "io.setting": (key, fallback) => /^BRIN_(HOST|PORT|LOG|MODE|DB|POOL|ORIGIN)$/.test(key) ? process.env[key] ?? fallback : fallback,
  "io.secret_matches": (key, candidate) => {
    if (!/^BRIN_TOKEN_[A-Z0-9_]+$/.test(key)) return false;
    const secret = process.env[key];
    if (!secret || Buffer.byteLength(secret) < 24 || Buffer.byteLength(candidate) > 1024) return false;
    return timingSafeEqual(hash(secret), hash(candidate));
  },
  "io.log": (line) => {
    process.stderr.write(line + "\n");
  },
  "io.checksum": (text) => hash(text).toString("hex"),
  "io.read_file": readFile,
  "io.write_file": writeFile,
  "io.open_db": openDb,
  "io.close_db": (db) => db.request("close"),
  "io.sql_script": (db, sql) => db.request("script", sql),
  "io.sql_run": (db, sql, args) => db.request("run", sql, args),
  "io.sql_rows": (db, sql, args) => db.request("rows", sql, args)
};

// runtime/host.mjs
async function startBrindle(program) {
  if (!isMainThread && workerData2?.brindleSql) return databaseWorker();
  try {
    await run(program, (defs) => ({ ...core(defs), ...transport, ...storage }));
  } finally {
    await disposeDatabases();
  }
}
export {
  startBrindle
};

async function __brindle(_host){
const _defs=Object.create(null);
const _rt=_host(_defs);
_defs["main.Service"]=()=>[["name","Text"],["version","Text"],["health","Text"],["notes","Text"],["openapi","Text"]];
_defs["main.Health"]=()=>[["ok","Bool"]];
_defs["main.Tick"]=()=>[["sequence","Int"]];
_defs["main.Upload"]=()=>[["data","Text"]];
_defs["main.Saved"]=()=>[["bytes","Int"]];

async function _v45(_v29){
return ({["name"]:"Brook Notes",["version"]:"1.0.0",["health"]:"/health",["notes"]:"/notes",["openapi"]:"/openapi.json"});}

async function _v55(_v47){
return ({["ok"]:true});}

async function _v66(_v57){
_v576("Text",_v57["state"],"api","notes-v1");}

async function _v87(_v68,_v70){
_v576("Text",_v70["headers"],"x-api",_v599("Text",_v68["state"],"api"));
return _v70;}

async function _v127(_v89){
_v3267(_v89);
for(const _v119 of [1,2,3]){
(await _v3287("main.Tick",_v89,({["sequence"]:_v119})));
(await _v617(20));}
return _v3257(_v89);}

async function _v157(_v129,_v131){
let _v133=0;
while((_v133 < 32)){
const _v143=(await _v979(_v131));
(await _v984(_v131,_v143));
_v133=_rt.int(_v133 + (1));}}

async function _v186(_v159,_v161){
(await _v1015(_v1276(_v159,"name"),_v161["data"]));
return ({["bytes"]:_v460(_v161["data"])});}

async function _v203(_v188){
return (await _v3383(_v1276(_v188,"name")));}

function _v329(_v205){
const _v210=_v1202();
_v1654(_v210,"tag",_v66);
_v1686(_v210,"api-version",_v87);
_v1725(_v210,"editor","BRIN_TOKEN_EDITOR");
_v1725(_v210,"files","BRIN_TOKEN_FILES");
_v2453("main.Service",_v210,"/",_v45);
_v2453("main.Health",_v210,"/health",_v55);
_v5549(_v210,_v205);
_v2412(_v210,"GET","/events",_v127);
_v3353(_v210,"/echo",_v157);
_v2412(_v210,"GET","/files/:name",_v203);
_v2650("main.Upload","main.Saved",_v210,"/files/:name",_v186);
_v1788(_v210,"GET","/files/:name","files");
_v1788(_v210,"PUT","/files/:name","files");
_v4122(_v210,"Brook Notes","1.0.0");
return _v210;}

async function _v381(){
const _v348=(await _v5159(_v993("BRIN_DB","notes.sqlite"),_v452(_v993("BRIN_POOL","2"))));
try{
const _v353=_v329(_v348);
(await _v3666(_v353,_v452(_v993("BRIN_PORT","3000"))));}finally{
(await _v4563(_v348["pool"]));}}
_defs["core.Error"]=()=>[["code","Text"],["message","Text"]];
const _v436=_rt["core.encode"];
const _v441=_rt["core.decode"];
const _v444=_rt["core.schema"];
const _v448=_rt["core.show"];
const _v452=_rt["core.parse_int"];
const _v456=_rt["core.length"];
const _v460=_rt["core.bytes"];
const _v464=_rt["core.trim"];
const _v468=_rt["core.lower"];
const _v478=_rt["core.starts"];
const _v484=_rt["core.ends"];
const _v490=_rt["core.contains"];
const _v497=_rt["core.split"];
const _v504=_rt["core.join"];
const _v512=_rt["core.slice"];
const _v518=_rt["core.size"];
const _v526=_rt["core.at"];
const _v535=_rt["core.append"];
const _v567=_rt["core.table"];
const _v576=_rt["core.put"];
const _v583=_rt["core.remove"];
const _v591=_rt["core.has"];
const _v599=_rt["core.lookup"];
const _v606=_rt["core.keys"];
const _v612=_rt["core.count"];
const _v614=_rt["core.now_ms"];
const _v617=_rt["core.sleep"];
const _v623=_rt["core.channel"];
const _v630=_rt["core.send"];
const _v636=_rt["core.receive"];
const _v641=_rt["core.close"];

function _v672(_t642,_v645,_v647,_v649){
if((!(_v591(_t642,_v645,_v647)))){
return _v649;}
try{
return _v599(_t642,_v645,_v647);}catch(_e670){const _v670=_rt.caught(_e670);{
return _v649;}}}
_defs["io.Head"]=()=>[["method","Text"],["path","Text"],["query",["Table","Text"]],["headers",["Table","Text"]],["upgrade","Bool"],["id","Text"]];
const _v923=_rt["io.listen"];
const _v927=_rt["io.head"];
const _v933=_rt["io.read_body"];
const _v943=_rt["io.respond"];
const _v951=_rt["io.begin"];
const _v956=_rt["io.write"];
const _v959=_rt["io.end"];
const _v963=_rt["io.started"];
const _v967=_rt["io.decode_part"];
const _v975=_rt["io.upgrade"];
const _v979=_rt["io.read_frame"];
const _v984=_rt["io.write_frame"];
const _v987=_rt["io.close_socket"];
const _v993=_rt["io.setting"];
const _v999=_rt["io.secret_matches"];
const _v1002=_rt["io.log"];
const _v1006=_rt["io.checksum"];
const _v1010=_rt["io.read_file"];
const _v1015=_rt["io.write_file"];
const _v1019=_rt["io.open_db"];
const _v1022=_rt["io.close_db"];
const _v1027=_rt["io.sql_script"];
const _v1036=_rt["io.sql_run"];
const _v1045=_rt["io.sql_rows"];
_defs["brook.Request"]=()=>[["exchange","Exchange"],["method","Text"],["path","Text"],["pattern","Text"],["params",["Table","Text"]],["query",["Table","Text"]],["numbers",["Table","Int"]],["headers",["Table","Text"]],["state",["Table","Text"]],["id","Text"]];
_defs["brook.Reply"]=()=>[["status","Int"],["media","Text"],["body","Text"],["headers",["Table","Text"]]];
_defs["brook.Numeric"]=()=>[["path","Bool"],["low","Int"],["high","Int"],["fallback","Int"]];
_defs["brook.Route"]=()=>[["method","Text"],["pattern","Text"],["parts",["List","Text"]],["handler",["Job","brook.Request","brook.Reply"]],["input","Text"],["output","Text"],["numbers",["Table","brook.Numeric"]],["status","Int"]];
_defs["brook.App"]=()=>[["routes",["Table","brook.Route"]],["dynamic",["Table","brook.Route"]],["before_hooks",["Table",["Job","brook.Request","Unit"]]],["after_hooks",["Table",["Job","brook.Request","brook.Reply","brook.Reply"]]],["credentials",["Table","Text"]],["logging","Bool"],["roles",["Table","Text"]]];
_defs["brook.Access"]=()=>[["kind","Text"],["id","Text"],["method","Text"],["route","Text"],["status","Int"],["ms","Int"]];
_defs["brook.Problem"]=()=>[["error","Text"],["message","Text"],["request_id","Text"]];

function _v1202(){
return ({["routes"]:_v567("brook.Route"),["dynamic"]:_v567("brook.Route"),["before_hooks"]:_v567(["Job","brook.Request","Unit"]),["after_hooks"]:_v567(["Job","brook.Request","brook.Reply","brook.Reply"]),["credentials"]:_v567("Text"),["logging"]:(_v993("BRIN_LOG","on") !== "off"),["roles"]:_v567("Text")});}

function _v1224(_v1204,_v1206,_v1208){
return ({["status"]:_v1204,["media"]:_v1206,["body"]:_v1208,["headers"]:_v567("Text")});}

function _v1237(_v1226,_v1228){
return _v1224(_v1226,"text/plain; charset=utf-8",_v1228);}

function _v1253(_t1238,_v1240,_v1242){
return _v1224(_v1240,"application/json; charset=utf-8",_v436(_t1238,_v1242));}

function _v1276(_v1264,_v1266){
return _v599("Text",_v1264["params"],_v1266);}

function _v1292(_v1278,_v1280){
return _v672("Text",_v1278["headers"],_v468(_v1280),"");}

function _v1437(_v1310,_v1312,_v1314,_v1316,_v1318){
const _v1323=_v1738(_v1312,_v1314);
if(((((!(_v591("brook.Route",_v1310["routes"],_v1323))) || (_v1316 === "")) || (_v460(_v1316) > 128)) || (_v1318["low"] > _v1318["high"]))){
throw _rt.failure(({["code"]:"config",["message"]:"Invalid route, name or numeric bounds"}));}
const _v1361=_v599("brook.Route",_v1310["routes"],_v1323);
if(_v591("brook.Numeric",_v1361["numbers"],_v1316)){
throw _rt.failure(({["code"]:"config",["message"]:"Duplicate numeric parameter"}));}
let _v1377=false;
for(const _v1390 of _v1361["parts"]){
if((_v1390 === (":" + _v1316))){
_v1377=true;}}
if((_v1377 !== _v1318["path"])){
throw _rt.failure(({["code"]:"config",["message"]:"Path and query names must be distinct and path names must exist"}));}
if(((!(_v1318["path"])) && ((_v1318["fallback"] < _v1318["low"]) || (_v1318["fallback"] > _v1318["high"])))){
throw _rt.failure(({["code"]:"config",["message"]:"Numeric default outside bounds"}));}
_v576("brook.Numeric",_v1361["numbers"],_v1316,_v1318);}

function _v1469(_v1439,_v1441,_v1443,_v1445,_v1447,_v1449){
_v1437(_v1439,_v1441,_v1443,_v1445,({["path"]:true,["low"]:_v1447,["high"]:_v1449,["fallback"]:_v1447}));}

function _v1503(_v1471,_v1473,_v1475,_v1477,_v1479,_v1481,_v1483){
_v1437(_v1471,_v1473,_v1475,_v1477,({["path"]:false,["low"]:_v1479,["high"]:_v1481,["fallback"]:_v1483}));}

function _v1594(_v1505,_v1507){
for(const _v1592 of _v606("brook.Numeric",_v1505["numbers"])){
const _v1518=_v599("brook.Numeric",_v1505["numbers"],_v1592);
let _v1521=_v1518["fallback"];
if(_v1518["path"]){
_v1521=_v452(_v1276(_v1507,_v1592));}else if(_v591("Text",_v1507["query"],_v1592)){
_v1521=_v452(_v599("Text",_v1507["query"],_v1592));}
if(((_v1521 < _v1518["low"]) || (_v1521 > _v1518["high"]))){
throw _rt.failure(({["code"]:"invalid",["message"]:((((_v1592 + " must be ") + _v448(_v1518["low"])) + "..") + _v448(_v1518["high"]))}));}
_v576("Int",_v1507["numbers"],_v1592,_v1521);}}

function _v1623(_v1596,_v1598){
if((!(_v591("Int",_v1596["numbers"],_v1598)))){
throw _rt.failure(({["code"]:"config",["message"]:"Declare this parameter with int_path or int_query"}));}
return _v599("Int",_v1596["numbers"],_v1598);}

function _v1654(_v1625,_v1627,_v1631){
if(_v591(["Job","brook.Request","Unit"],_v1625["before_hooks"],_v1627)){
throw _rt.failure(({["code"]:"duplicate",["message"]:"Duplicate middleware"}));}
_v576(["Job","brook.Request","Unit"],_v1625["before_hooks"],_v1627,_v1631);}

function _v1686(_v1656,_v1658,_v1663){
if(_v591(["Job","brook.Request","brook.Reply","brook.Reply"],_v1656["after_hooks"],_v1658)){
throw _rt.failure(({["code"]:"duplicate",["message"]:"Duplicate middleware"}));}
_v576(["Job","brook.Request","brook.Reply","brook.Reply"],_v1656["after_hooks"],_v1658,_v1663);}

function _v1725(_v1688,_v1690,_v1692){
if((((_v1690 === "") || (!(_v478(_v1692,"BRIN_TOKEN_")))) || _v591("Text",_v1688["credentials"],_v1690))){
throw _rt.failure(({["code"]:"config",["message"]:"Invalid or duplicate credential"}));}
_v576("Text",_v1688["credentials"],_v1690,_v1692);}

function _v1738(_v1727,_v1729){
return ((_v1727 + " ") + _v1729);}

function _v1788(_v1740,_v1742,_v1744,_v1746){
const _v1751=_v1738(_v1742,_v1744);
if((((!(_v591("brook.Route",_v1740["routes"],_v1751))) || (!(_v591("Text",_v1740["credentials"],_v1746)))) || _v591("Text",_v1740["roles"],_v1751))){
throw _rt.failure(({["code"]:"config",["message"]:"Unknown route or role, or duplicate protection"}));}
_v576("Text",_v1740["roles"],_v1751,_v1746);}

function _v1889(_v1790,_v1792){
const _v1799=_v1738(_v1792["method"],_v1792["pattern"]);
if((!(_v591("Text",_v1790["roles"],_v1799)))){
return;}
const _v1815=_v599("Text",_v1790["roles"],_v1799);
const _v1820=_v1292(_v1792,"authorization");
let _v1822=false;
if(_v478(_v1820,"Bearer ")){
const _v1835=_v512(_v1820,7,_v456(_v1820));
for(const _v1868 of _v606("Text",_v1790["credentials"])){
if(_v999(_v599("Text",_v1790["credentials"],_v1868),_v1835)){
_v1822=true;
if((_v1868 === _v1815)){
_v576("Text",_v1792["state"],"role",_v1868);
return;}}}}
if(_v1822){
throw _rt.failure(({["code"]:"forbidden",["message"]:"Insufficient permission"}));}
throw _rt.failure(({["code"]:"unauthorized",["message"]:"Bearer token required"}));}

function _v2087(_v1891,_v1893){
if((_v1891 === "/")){
return [];}
if(((((!(_v478(_v1891,"/"))) || _v484(_v1891,"/")) || _v490(_v1891,"//")) || (_v460(_v1891) > 4096))){
throw _rt.failure(({["code"]:"invalid",["message"]:"Invalid path"}));}
let _v1936=[];
const _v1940=_v567("Bool");
for(const _v2083 of _v497(_v1891,"/")){
if((_v2083 === "")){
continue;}
const _v1956=_v967(_v2083);
if(((((((_v1956 === ".") || (_v1956 === "..")) || _v490(_v1956,"/")) || _v490(_v1956,"\\")) || _v490(_v1956,"\u0000")) || (_v460(_v1956) > 256))){
throw _rt.failure(({["code"]:"invalid",["message"]:"Invalid path segment"}));}
if(_v1893){
if(((((((_v1956 !== _v2083) || _v490(_v2083,"{")) || _v490(_v2083,"}")) || _v490(_v2083,"?")) || _v490(_v2083,"#")) || _v490(_v2083," "))){
throw _rt.failure(({["code"]:"config",["message"]:"Use literal segments or :name"}));}
if(_v478(_v2083,":")){
if(((_v2083 === ":") || _v591("Bool",_v1940,_v2083))){
throw _rt.failure(({["code"]:"config",["message"]:"Invalid or repeated parameter"}));}
_v576("Bool",_v1940,_v2083,true);}}
_v1936=_v535("Text",_v1936,_v1956);
if((_v518("Text",_v1936) > 32)){
throw _rt.failure(({["code"]:"invalid",["message"]:"Too many path parts"}));}}
return _v1936;}

function _v2143(_v2090,_v2093){
if((_v518("Text",_v2090) !== _v518("Text",_v2093))){
return false;}
let _v2107=0;
for(const _v2139 of _v2090){
const _v2114=_v526("Text",_v2093,_v2107);
if((((_v2139 !== _v2114) && (!(_v478(_v2139,":")))) && (!(_v478(_v2114,":"))))){
return false;}
_v2107=_rt.int(_v2107 + 1);}
return true;}

function _v2198(_v2146,_v2149){
if((_v518("Text",_v2146) !== _v518("Text",_v2149))){
return false;}
let _v2163=0;
for(const _v2194 of _v2146){
const _v2170=_v526("Text",_v2149,_v2163);
if(((_v2194 !== _v2170) && ((!(_v478(_v2194,":"))) || (!(_v478(_v2170,":")))))){
return false;}
_v2163=_rt.int(_v2163 + (1));}
return true;}

function _v2389(_v2200,_v2202,_v2204,_v2208,_v2210,_v2212,_v2214){
if(((((((_v2202 !== "GET") && (_v2202 !== "POST")) && (_v2202 !== "PUT")) && (_v2202 !== "DELETE")) && (_v2202 !== "PATCH")) && (_v2202 !== "WS"))){
throw _rt.failure(({["code"]:"config",["message"]:"Unsupported method"}));}
const _v2251=_v1738(_v2202,_v2204);
if(_v591("brook.Route",_v2200["routes"],_v2251)){
throw _rt.failure(({["code"]:"duplicate",["message"]:("Duplicate route " + _v2251)}));}
const _v2273=_v2087(_v2204,true);
const _v2294=({["method"]:_v2202,["pattern"]:_v2204,["parts"]:_v2273,["handler"]:_v2208,["input"]:_v2210,["output"]:_v2212,["numbers"]:_v567("brook.Numeric"),["status"]:_v2214});
if(_v490(_v2204,"/:")){
for(const _v2371 of _v606("brook.Route",_v2200["dynamic"])){
const _v2309=_v599("brook.Route",_v2200["dynamic"],_v2371);
if((((((_v2202 !== "WS") && (_v2309["method"] !== "WS")) && (_v2309["pattern"] !== _v2204)) && _v2198(_v2273,_v2309["parts"])) && (_v2309["method"] !== _v2202))){
throw _rt.failure(({["code"]:"config",["message"]:"Keep path parameter names consistent across methods"}));}
if(((_v2309["method"] === _v2202) && _v2143(_v2273,_v2309["parts"]))){
throw _rt.failure(({["code"]:"duplicate",["message"]:((("Overlapping routes " + _v2251) + " and ") + _v2371)}));}}
_v576("brook.Route",_v2200["dynamic"],_v2251,_v2294);}
_v576("brook.Route",_v2200["routes"],_v2251,_v2294);}

function _v2412(_v2391,_v2393,_v2395,_v2399){
_v2389(_v2391,_v2393,_v2395,_v2399,"","",200);}

function _v2453(_t2413,_v2415,_v2417,_v2421){
const _v2438=(async (_v2423)=>{
const _v2430=(await _v2421(_v2423));
return _v1253(_t2413,200,_v2430);});
_v2389(_v2415,"GET",_v2417,_v2438,"",_v444(_t2413),200);}

async function _v2549(_t2454,_v2456){
const _v2467=_v497(_v468(_v1292(_v2456,"content-type")),";");
const _v2475=_v464(_v526("Text",_v2467,0));
if((_v518("Text",_v2467) > 1)){
const _v2488=_v464(_v526("Text",_v2467,1));
if(((_v518("Text",_v2467) !== 2) || ((_v2488 !== "charset=utf-8") && (_v2488 !== "charset=\"utf-8\"")))){
throw _rt.failure(({["code"]:"media",["message"]:"Use UTF-8 JSON"}));}}
if(((_v2475 !== "application/json") || (_v1292(_v2456,"content-encoding") !== ""))){
throw _rt.failure(({["code"]:"media",["message"]:"Expected application/json without compression"}));}
const _v2541=(await _v933(_v2456["exchange"],65536));
return _v441(_t2454,_v2541);}

function _v2606(_t2550,_t2551,_v2553,_v2555,_v2557,_v2559,_v2564){
const _v2589=(async (_v2566)=>{
const _v2574=(await _v2549(_t2550,_v2566));
const _v2581=(await _v2564(_v2566,_v2574));
return _v1253(_t2551,_v2559,_v2581);});
_v2389(_v2553,_v2555,_v2557,_v2589,_v444(_t2550),_v444(_t2551),_v2559);}

function _v2628(_t2607,_t2608,_v2610,_v2612,_v2617){
_v2606(_t2607,_t2608,_v2610,"POST",_v2612,201,_v2617);}

function _v2650(_t2629,_t2630,_v2632,_v2634,_v2639){
_v2606(_t2629,_t2630,_v2632,"PUT",_v2634,200,_v2639);}

function _v2739(_v2674,_v2677,_v2680){
if((_v518("Text",_v2674["parts"]) !== _v518("Text",_v2677))){
return false;}
let _v2695=0;
for(const _v2735 of _v2674["parts"]){
const _v2703=_v526("Text",_v2677,_v2695);
if(_v478(_v2735,":")){
_v576("Text",_v2680,_v512(_v2735,1,_v456(_v2735)),_v2703);}else if((_v2735 !== _v2703)){
return false;}
_v2695=_rt.int(_v2695 + 1);}
return true;}

function _v2906(_v2741,_v2743,_v2745,_v2748){
const _v2754=_v1738(_v2743,_v2745);
if((_v591("brook.Route",_v2741["routes"],_v2754) && (!(_v591("brook.Route",_v2741["dynamic"],_v2754))))){
return _v599("brook.Route",_v2741["routes"],_v2754);}
const _v2781=_v2087(_v2745,false);
const _v2788=("/" + _v504(_v2781,"/"));
const _v2793=_v1738(_v2743,_v2788);
if((_v591("brook.Route",_v2741["routes"],_v2793) && (!(_v591("brook.Route",_v2741["dynamic"],_v2793))))){
return _v599("brook.Route",_v2741["routes"],_v2793);}
let _v2816=false;
for(const _v2866 of _v606("brook.Route",_v2741["dynamic"])){
const _v2827=_v599("brook.Route",_v2741["dynamic"],_v2866);
const _v2831=_v567("Text");
if(_v2739(_v2827,_v2781,_v2831)){
if((_v2827["method"] === _v2743)){
for(const _v2856 of _v606("Text",_v2831)){
_v576("Text",_v2748,_v2856,_v599("Text",_v2831,_v2856));}
return _v2827;}
_v2816=true;}}
for(const _v2887 of ["GET","POST","PUT","DELETE","PATCH","WS"]){
if(_v591("brook.Route",_v2741["routes"],_v1738(_v2887,_v2788))){
_v2816=true;}}
if(_v2816){
throw _rt.failure(({["code"]:"method",["message"]:"Method not allowed"}));}
throw _rt.failure(({["code"]:"missing",["message"]:"Route not found"}));}

function _v2988(_v2908,_v2910){
const _v2915=_v567("Bool");
for(const _v2979 of ["GET","POST","PUT","PATCH","DELETE","WS"]){
try{
const _v2932=_v2906(_v2908,_v2979,_v2910,_v567("Text"));
if((_v2979 === "WS")){
_v576("Bool",_v2915,"GET",true);}else {
_v576("Bool",_v2915,_v2979,true);
if((_v2979 === "GET")){
_v576("Bool",_v2915,"HEAD",true);}}}catch(_e2977){const _v2977=_rt.caught(_e2977);{
if(((_v2977["code"] !== "method") && (_v2977["code"] !== "missing"))){
throw _rt.failure(_v2977);}}}}
return _v504(_v606("Bool",_v2915),", ");}

function _v3033(_v2991,_v2993,_v2995){
_v576("Text",_v2991,"x-request-id",_v2995);
_v576("Text",_v2991,"content-type",_v2993);
_v576("Text",_v2991,"x-content-type-options","nosniff");
_v576("Text",_v2991,"referrer-policy","no-referrer");
_v576("Text",_v2991,"content-security-policy","default-src 'none'; frame-ancestors 'none'");
_v576("Text",_v2991,"cache-control","no-store");}

function _v3107(_v3035){
if(((_v3035 === "invalid") || (_v3035 === "range"))){
return 400;}
if((_v3035 === "unauthorized")){
return 401;}
if((_v3035 === "forbidden")){
return 403;}
if((_v3035 === "missing")){
return 404;}
if((_v3035 === "method")){
return 405;}
if((_v3035 === "conflict")){
return 409;}
if((_v3035 === "too_large")){
return 413;}
if((_v3035 === "media")){
return 415;}
if((_v3035 === "busy")){
return 503;}
return 500;}

function _v3164(_v3109,_v3111){
const _v3117=_v3107(_v3109["code"]);
if((_v3117 >= 500)){
return _v1253("brook.Problem",_v3117,({["error"]:"internal",["message"]:"Service unavailable",["request_id"]:_v3111}));}
const _v3148=_v1253("brook.Problem",_v3117,({["error"]:_v3109["code"],["message"]:_v3109["message"],["request_id"]:_v3111}));
if((_v3117 === 401)){
_v576("Text",_v3148["headers"],"www-authenticate","Bearer");}
return _v3148;}

function _v3199(_v3166,_v3168,_v3170){
if(_v963(_v3166)){
return;}
_v3033(_v3168["headers"],_v3168["media"],_v3170);
_v943(_v3166,_v3168["status"],_v3168["headers"],_v3168["body"]);}

function _v3225(_v3201,_v3203){
const _v3207=_v567("Text");
_v3033(_v3207,_v3203,_v3201["id"]);
_v951(_v3201["exchange"],200,_v3207);}

async function _v3240(_v3227,_v3229){
(await _v956(_v3227["exchange"],_v3229));}

function _v3257(_v3242){
_v959(_v3242["exchange"]);
return _v1237(200,"");}

function _v3267(_v3259){
_v3225(_v3259,"text/event-stream; charset=utf-8");}

async function _v3287(_t3268,_v3270,_v3272){
(await _v3240(_v3270,(("data: " + _v436(_t3268,_v3272)) + "\n\n")));}

function _v3353(_v3289,_v3291,_v3296){
const _v3343=(async (_v3298)=>{
const _v3307=(await _v975(_v3298["exchange"]));
try{
(await _v3296(_v3298,_v3307));}catch(_e3330){const _v3330=_rt.caught(_e3330);{
_v987(_v3307);
if((_v3330["code"] !== "closed")){
throw _rt.failure(_v3330);}}}
_v987(_v3307);
return _v1237(101,"");});
_v2412(_v3289,"WS",_v3291,_v3343);}

async function _v3383(_v3355){
const _v3363=(await _v1010(_v3355));
const _v3368=_v1237(200,_v3363);
_v576("Text",_v3368["headers"],"content-disposition",(("attachment; filename=\"" + _v3355) + "\""));
return _v3368;}

async function _v3468(_v3385,_v3387,_v3389){
_v1889(_v3385,_v3389);
if((_v612("brook.Numeric",_v3387["numbers"]) > 0)){
_v1594(_v3387,_v3389);}
for(const _v3429 of _v606(["Job","brook.Request","Unit"],_v3385["before_hooks"])){
const _v3421=_v599(["Job","brook.Request","Unit"],_v3385["before_hooks"],_v3429);
(await _v3421(_v3389));}
let _v3436=(await _v3387["handler"](_v3389));
if((!(_v963(_v3389["exchange"])))){
for(const _v3462 of _v606(["Job","brook.Request","brook.Reply","brook.Reply"],_v3385["after_hooks"])){
const _v3453=_v599(["Job","brook.Request","brook.Reply","brook.Reply"],_v3385["after_hooks"],_v3462);
_v3436=(await _v3453(_v3389,_v3436));}}
return _v3436;}

async function _v3640(_v3470,_v3472){
const _v3475=_v614();
const _v3480=_v927(_v3472);
let _v3483=_v3480["method"];
if(_v3480["upgrade"]){
_v3483="WS";}else if((_v3483 === "HEAD")){
_v3483="GET";}
let _v3498="";
let _v3500=500;
try{
const _v3504=_v567("Text");
const _v3513=_v2906(_v3470,_v3483,_v3480["path"],_v3504);
_v3498=_v3513["pattern"];
const _v3547=({["exchange"]:_v3472,["method"]:_v3483,["path"]:_v3480["path"],["pattern"]:_v3498,["params"]:_v3504,["query"]:_v3480["query"],["numbers"]:_v567("Int"),["headers"]:_v3480["headers"],["id"]:_v3480["id"],["state"]:_v567("Text")});
const _v3555=(await _v3468(_v3470,_v3513,_v3547));
_v3500=_v3555["status"];
_v3199(_v3472,_v3555,_v3480["id"]);}catch(_e3610){const _v3610=_rt.caught(_e3610);{
const _v3573=_v3164(_v3610,_v3480["id"]);
_v3500=_v3573["status"];
if((_v3500 === 405)){
_v576("Text",_v3573["headers"],"allow",_v2988(_v3470,_v3480["path"]));}
if((!(_v963(_v3472)))){
_v3199(_v3472,_v3573,_v3480["id"]);}}}
if(_v3470["logging"]){
_v1002(_v436("brook.Access",({["kind"]:"request",["id"]:_v3480["id"],["method"]:_v3483,["route"]:_v3498,["status"]:_v3500,["ms"]:_rt.int(_v614() - _v3475)})));}}

async function _v3666(_v3642,_v3644){
const _v3656=(async (_v3646)=>{
(await _v3640(_v3642,_v3646));});
(await _v923(_v3644,_v3656));}

function _v3714(_v3668){
let _v3673=[];
for(const _v3705 of _v3668["parts"]){
if(_v478(_v3705,":")){
_v3673=_v535("Text",_v3673,(("{" + _v512(_v3705,1,_v456(_v3705))) + "}"));}else {
_v3673=_v535("Text",_v3673,_v3705);}}
return ("/" + _v504(_v3673,"/"));}

function _v3725(_v3716){
return (("\"content\":{\"application/json\":{\"schema\":" + _v3716) + "}}");}

function _v3760(_v3727){
let _v3742=((("{\"type\":\"integer\",\"minimum\":" + _v448(_v3727["low"])) + ",\"maximum\":") + _v448(_v3727["high"]));
if((!(_v3727["path"]))){
_v3742=_v3742 + ((",\"default\":" + _v448(_v3727["fallback"])));}
return (_v3742 + "}");}

function _v3867(_v3762){
let _v3767=[];
for(const _v3821 of _v3762["parts"]){
if(_v478(_v3821,":")){
const _v3782=_v512(_v3821,1,_v456(_v3821));
let _v3786=_v444("Text");
if(_v591("brook.Numeric",_v3762["numbers"],_v3782)){
_v3786=_v3760(_v599("brook.Numeric",_v3762["numbers"],_v3782));}
_v3767=_v535("Text",_v3767,(((("{\"in\":\"path\",\"required\":true,\"schema\":" + _v3786) + ",\"name\":") + _v436("Text",_v3782)) + "}"));}}
for(const _v3856 of _v606("brook.Numeric",_v3762["numbers"])){
const _v3832=_v599("brook.Numeric",_v3762["numbers"],_v3856);
if((!(_v3832["path"]))){
_v3767=_v535("Text",_v3767,(((("{\"in\":\"query\",\"required\":false,\"schema\":" + _v3760(_v3832)) + ",\"name\":") + _v436("Text",_v3856)) + "}"));}}
return (("[" + _v504(_v3767,",")) + "]");}

function _v3949(_v3869,_v3871){
let _v3879=("{\"parameters\":" + _v3867(_v3869));
if((_v3871 !== "")){
_v3879=((_v3879 + ",\"security\":[{\"bearer\":[]}],\"x-role\":") + _v436("Text",_v3871));}
if((_v3869["input"] !== "")){
_v3879=(((_v3879 + ",\"requestBody\":{\"required\":true,") + _v3725(_v3869["input"])) + "}");}
_v3879=(((_v3879 + ",\"responses\":{\"") + _v448(_v3869["status"])) + "\":{\"description\":\"Success\"");
if((_v3869["output"] !== "")){
_v3879=((_v3879 + ",") + _v3725(_v3869["output"]));}
return (((_v3879 + "},\"default\":{\"description\":\"Failure\",") + _v3725(_v444("brook.Problem"))) + "}}}");}

function _v4087(_v3951,_v3953,_v3955){
const _v3961=_v567(["List","Text"]);
for(const _v4023 of _v606("brook.Route",_v3951["routes"])){
const _v3972=_v599("brook.Route",_v3951["routes"],_v4023);
if((_v3972["method"] === "WS")){
continue;}
const _v3984=_v3714(_v3972);
const _v3991=_v672("Text",_v3951["roles"],_v4023,"");
const _v4006=((_v436("Text",_v468(_v3972["method"])) + ":") + _v3949(_v3972,_v3991));
const _v4012=_v672(["List","Text"],_v3961,_v3984,[]);
_v576(["List","Text"],_v3961,_v3984,_v535("Text",_v4012,_v4006));}
let _v4027=[];
for(const _v4052 of _v606(["List","Text"],_v3961)){
_v4027=_v535("Text",_v4027,(((_v436("Text",_v4052) + ":{") + _v504(_v599(["List","Text"],_v3961,_v4052),",")) + "}"));}
const _v4066=(((("{\"title\":" + _v436("Text",_v3953)) + ",\"version\":") + _v436("Text",_v3955)) + "}");
const _v4068="{\"securitySchemes\":{\"bearer\":{\"type\":\"http\",\"scheme\":\"bearer\"}}}";
return (((((("{\"openapi\":\"3.1.0\",\"info\":" + _v4066) + ",\"components\":") + _v4068) + ",\"paths\":{") + _v504(_v4027,",")) + "}}");}

function _v4122(_v4089,_v4091,_v4093){
const _v4100=_v4087(_v4089,_v4091,_v4093);
const _v4112=(async (_v4102)=>{
return _v1224(200,"application/json; charset=utf-8",_v4100);});
_v2412(_v4089,"GET","/openapi.json",_v4112);}

function _v4267(_t4227,_v4229,_v4231,_v4235){
const _v4252=(async (_v4237)=>{
const _v4244=(await _v4235(_v4237));
return _v1253(_t4227,200,_v4244);});
_v2389(_v4229,"DELETE",_v4231,_v4252,"",_v444(_t4227),200);}
_defs["db.Pool"]=()=>[["idle",["Channel","Connection"]],["width","Int"],["state",["Table","Bool"]]];
_defs["db.Migration"]=()=>[["version","Int"],["sql","Text"]];
_defs["db.Applied"]=()=>[["version","Int"],["checksum","Text"]];

async function _v4513(_v4412,_v4414){
if((((_v4414 < 1) || (_v4414 > 8)) || ((_v4412 === ":memory:") && (_v4414 !== 1)))){
throw _rt.failure(({["code"]:"config",["message"]:"Pool size must be 1..8, or 1 for memory"}));}
const _v4446=_v623("Connection",_v4414);
let _v4448=0;
try{
while((_v4448 < _v4414)){
const _v4458=(await _v1019(_v4412));
(await _v630("Connection",_v4446,_v4458));
_v4448=_rt.int(_v4448 + 1);}}catch(_e4500){const _v4500=_rt.caught(_e4500);{
while((_v4448 > 0)){
(await _v1022((await _v636("Connection",_v4446))));
_v4448=_rt.int(_v4448 - 1);}
_v641("Connection",_v4446);
throw _rt.failure(_v4500);}}
return ({["idle"]:_v4446,["width"]:_v4414,["state"]:_v567("Bool")});}

async function _v4563(_v4515){
if(_v591("Bool",_v4515["state"],"closed")){
return;}
_v576("Bool",_v4515["state"],"closed",true);
let _v4532=0;
while((_v4532 < _v4515["width"])){
const _v4543=(await _v636("Connection",_v4515["idle"]));
(await _v1022(_v4543));
_v4532=_rt.int(_v4532 + 1);}
_v641("Connection",_v4515["idle"]);}

function _v4581(_v4565){
if(_v591("Bool",_v4565["state"],"closed")){
throw _rt.failure(({["code"]:"closed",["message"]:"Pool is closed"}));}}

async function _v4620(_t4582,_v4584,_v4588){
_v4581(_v4584);
const _v4601=(await _v636("Connection",_v4584["idle"]));
try{
return (await _v4588(_v4601));}finally{
(await _v630("Connection",_v4584["idle"],_v4601));}}

async function _v4652(_v4622,_v4624,_v4627){
const _v4643=(async (_v4630)=>{
return (await _v1036(_v4630,_v4624,_v4627));});
return (await _v4620("Int",_v4622,_v4643));}

async function _v4694(_t4653,_v4655,_v4657,_v4660){
const _v4685=(async (_v4664)=>{
const _v4675=(await _v1045(_v4664,_v4657,_v4660));
return _v441(["List",_t4653],_v4675);});
return (await _v4620(["List",_t4653],_v4655,_v4685));}

async function _v4748(_t4695,_v4697,_v4699,_v4702){
const _v4712=(await _v4694(_t4695,_v4697,_v4699,_v4702));
if((_v518(_t4695,_v4712) === 0)){
throw _rt.failure(({["code"]:"missing",["message"]:"Row not found"}));}
if((_v518(_t4695,_v4712) !== 1)){
throw _rt.failure(({["code"]:"database",["message"]:"Expected exactly one row"}));}
return _v526(_t4695,_v4712,0);}

async function _v4814(_t4749,_v4751,_v4755){
const _v4805=(async (_v4758)=>{
(await _v1027(_v4758,"BEGIN IMMEDIATE"));
let _v4769=false;
try{
const _v4775=(await _v4755(_v4758));
(await _v1027(_v4758,"COMMIT"));
_v4769=true;
return _v4775;}finally{
if((!(_v4769))){
(await _v1027(_v4758,"ROLLBACK"));}}});
return (await _v4620(_t4749,_v4751,_v4805));}

async function _v4968(_v4816,_v4819){
const _v4959=(async (_v4821)=>{
(await _v1027(_v4821,"CREATE TABLE IF NOT EXISTS _brook_migrations(version INTEGER PRIMARY KEY, checksum TEXT NOT NULL)"));
const _v4838=(await _v1045(_v4821,"SELECT version, checksum FROM _brook_migrations ORDER BY version",[]));
const _v4845=_v441(["List","db.Applied"],_v4838);
if((_v518("db.Applied",_v4845) > _v518("db.Migration",_v4819))){
throw _rt.failure(({["code"]:"migration",["message"]:"Database schema is newer than the application"}));}
let _v4863=0;
for(const _v4956 of _v4819){
const _v4870=_v1006(_v4956["sql"]);
if((_v4956["version"] !== _rt.int(_v4863 + 1))){
throw _rt.failure(({["code"]:"migration",["message"]:"Migration versions must start at 1 without gaps"}));}
if((_v4863 < _v518("db.Applied",_v4845))){
const _v4896=_v526("db.Applied",_v4845,_v4863);
if(((_v4896["version"] !== _v4956["version"]) || (_v4896["checksum"] !== _v4870))){
throw _rt.failure(({["code"]:"migration",["message"]:("Changed migration " + _v448(_v4956["version"]))}));}}else {
(await _v1027(_v4821,_v4956["sql"]));
const _v4944=(await _v1036(_v4821,"INSERT INTO _brook_migrations VALUES(?, ?)",[_v448(_v4956["version"]),_v4870]));
_rt.assert((_v4944 === 1),"db:138:9");}
_v4863=_rt.int(_v4863 + 1);}});
(await _v4814("Unit",_v4816,_v4959));}
_defs["db.ResultRow"]=()=>[["name","Text"]];
_defs["notes.Draft"]=()=>[["title","Text"],["body","Text"]];
_defs["notes.Note"]=()=>[["id","Int"],["title","Text"],["body","Text"]];
_defs["notes.Removal"]=()=>[["deleted","Int"]];
_defs["notes.Store"]=()=>[["pool","db.Pool"],["recent",["cache.Cache","notes.Note"]]];

async function _v5159(_v5116,_v5118){
const _v5127=(await _v4513(_v5116,_v5118));
const _v5135=({["version"]:1,["sql"]:"CREATE TABLE notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL)"});
(await _v4968(_v5127,[_v5135]));
return ({["pool"]:_v5127,["recent"]:_v5707("notes.Note",128,30000)});}

function _v5192(_v5161){
if((((_v464(_v5161["title"]) === "") || (_v456(_v5161["title"]) > 120)) || (_v456(_v5161["body"]) > 10000))){
throw _rt.failure(({["code"]:"invalid",["message"]:"Use a title of 1..120 characters and up to 10000 body characters"}));}}

async function _v5223(_v5194,_v5196){
_v5192(_v5196);
const _v5204="INSERT INTO notes(title,body) VALUES(?,?) RETURNING id,title,body";
return (await _v4748("notes.Note",_v5194["pool"],_v5204,[_v464(_v5196["title"]),_v5196["body"]]));}

async function _v5256(_v5225,_v5227){
const _v5244=(async ()=>{
return (await _v4748("notes.Note",_v5225["pool"],"SELECT id,title,body FROM notes WHERE id=?",[_v5227]));});
return (await _v5896("notes.Note",_v5225["recent"],_v5227,_v5244));}

async function _v5299(_v5258,_v5260,_v5262){
_v5192(_v5262);
const _v5270="UPDATE notes SET title=?,body=? WHERE id=? RETURNING id,title,body";
const _v5288=(await _v4748("notes.Note",_v5258["pool"],_v5270,[_v464(_v5262["title"]),_v5262["body"],_v5260]));
_v5737("notes.Note",_v5258["recent"],_v5260);
return _v5288;}

async function _v5341(_v5301,_v5303){
const _v5315=(await _v4652(_v5301["pool"],"DELETE FROM notes WHERE id=?",[_v5303]));
if((_v5315 === 0)){
throw _rt.failure(({["code"]:"missing",["message"]:"Note not found"}));}
_v5737("notes.Note",_v5301["recent"],_v5303);
return ({["deleted"]:_v5315});}

function _v5549(_v5343,_v5345){
const _v5373=(async (_v5347)=>{
const _v5356=_v1623(_v5347,"limit");
return (await _v4694("notes.Note",_v5345["pool"],"SELECT id,title,body FROM notes ORDER BY id LIMIT ?",[_v448(_v5356)]));});
const _v5393=(async (_v5375)=>{
return (await _v5256(_v5345,_v448(_v1623(_v5375,"id"))));});
const _v5408=(async (_v5395,_v5397)=>{
return (await _v5223(_v5345,_v5397));});
const _v5431=(async (_v5410,_v5412)=>{
return (await _v5299(_v5345,_v448(_v1623(_v5410,"id")),_v5412));});
const _v5451=(async (_v5433)=>{
return (await _v5341(_v5345,_v448(_v1623(_v5433,"id"))));});
_v2453(["List","notes.Note"],_v5343,"/notes",_v5373);
_v2453("notes.Note",_v5343,"/notes/:id",_v5393);
_v2628("notes.Draft","notes.Note",_v5343,"/notes",_v5408);
_v2650("notes.Draft","notes.Note",_v5343,"/notes/:id",_v5431);
_v4267("notes.Removal",_v5343,"/notes/:id",_v5451);
_v1503(_v5343,"GET","/notes","limit",1,100,20);
for(const _v5520 of ["GET","PUT","DELETE"]){
_v1469(_v5343,_v5520,"/notes/:id","id",1,9007199254740991);}
_v1788(_v5343,"POST","/notes","editor");
_v1788(_v5343,"PUT","/notes/:id","editor");
_v1788(_v5343,"DELETE","/notes/:id","editor");}
_defs["cache.Item"]=(_t5632)=>[["value",_t5632],["expires","Int"]];
_defs["cache.Cache"]=(_t5638)=>[["items",["Table",["cache.Item",_t5638]]],["limit","Int"],["ttl","Int"],["epoch",["Table","Int"]]];

function _v5707(_t5651,_v5653,_v5655){
if(((((_v5653 < 1) || (_v5653 > 100000)) || (_v5655 < 1)) || (_v5655 > 86400000))){
throw _rt.failure(({["code"]:"config",["message"]:"Check cache capacity and TTL"}));}
const _v5685=_v567("Int");
_v576("Int",_v5685,"version",0);
return ({["items"]:_v567(["cache.Item",_t5651]),["limit"]:_v5653,["ttl"]:_v5655,["epoch"]:_v5685});}

function _v5737(_t5708,_v5711,_v5713){
_v583(["cache.Item",_t5708],_v5711["items"],_v5713);
const _v5726=_v672("Int",_v5711["epoch"],"version",0);
_v576("Int",_v5711["epoch"],"version",_rt.int(_v5726 + 1));}

function _v5790(_t5738,_v5741,_v5743,_v5745){
_v5737(_t5738,_v5741,_v5743);
if((_v612(["cache.Item",_t5738],_v5741["items"]) >= _v5741["limit"])){
_v583(["cache.Item",_t5738],_v5741["items"],_v526("Text",_v606(["cache.Item",_t5738],_v5741["items"]),0));}
_v576(["cache.Item",_t5738],_v5741["items"],_v5743,({["value"]:_v5745,["expires"]:_rt.int(_v614() + _v5741["ttl"])}));}

function _v5836(_t5791,_v5794,_v5796){
const _v5804=_v599(["cache.Item",_t5791],_v5794["items"],_v5796);
_v583(["cache.Item",_t5791],_v5794["items"],_v5796);
if((_v5804["expires"] <= _v614())){
throw _rt.failure(({["code"]:"missing",["message"]:"Expired cache entry"}));}
_v576(["cache.Item",_t5791],_v5794["items"],_v5796,_v5804);
return _v5804["value"];}

async function _v5896(_t5837,_v5840,_v5842,_v5845){
try{
return _v5836(_t5837,_v5840,_v5842);}catch(_e5863){const _v5863=_rt.caught(_e5863);{
if((_v5863["code"] !== "missing")){
throw _rt.failure(_v5863);}}}
const _v5870=_v599("Int",_v5840["epoch"],"version");
const _v5875=(await _v5845());
if((_v5870 === _v599("Int",_v5840["epoch"],"version"))){
_v5790(_t5837,_v5840,_v5842,_v5875);}
return _v5875;}
await _v381();
}
await startBrindle(__brindle);
