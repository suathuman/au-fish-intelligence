var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// ../netlify/lib/http.ts
async function upstream(url, timeoutMs = 15e3) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "user-agent": "au-fish-intelligence/1.0 (+netlify)" } });
    if (!r.ok)
      throw new Error(`upstream HTTP ${r.status}`);
    return r;
  } finally {
    clearTimeout(t);
  }
}
var json;
var init_http = __esm({
  "../netlify/lib/http.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    json = /* @__PURE__ */ __name((body, status = 200, maxAge = 0) => new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": maxAge ? `public, max-age=${maxAge}` : "no-store" }
    }), "json");
    __name(upstream, "upstream");
  }
});

// ../netlify/functions/canton.mts
var canton_default;
var init_canton = __esm({
  "../netlify/functions/canton.mts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_http();
    canton_default = /* @__PURE__ */ __name(async (req) => {
      const q = new URL(req.url).searchParams;
      const lat = Number(q.get("lat")), lng = Number(q.get("lng"));
      if (!Number.isFinite(lat) || !Number.isFinite(lng))
        return json({ error: "lat/lng" }, 400);
      const u = `https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometry=${lng},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:ch.swisstopo.swissboundaries3d-kanton-flaeche.fill&tolerance=0&returnGeometry=false&imageDisplay=1,1,96&mapExtent=${lng - 1e-3},${lat - 1e-3},${lng + 1e-3},${lat + 1e-3}&lang=de`;
      try {
        const j = await (await upstream(u, 8e3)).json();
        const a = j.results?.[0]?.attributes ?? null;
        const ak = a?.ak ?? a?.kantonskuerzel ?? null;
        return json({ canton: ak, name: a?.name ?? null, attributes: a }, 200, 86400);
      } catch (e) {
        return json({ error: String(e instanceof Error ? e.message : e) }, 502);
      }
    }, "default");
  }
});

// ../node_modules/zod/lib/index.mjs
function setErrorMap(map) {
  overrideErrorMap = map;
}
function getErrorMap() {
  return overrideErrorMap;
}
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      ctx.schemaErrorMap,
      overrideMap,
      overrideMap === errorMap ? void 0 : errorMap
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
function __classPrivateFieldGet(receiver, state, kind, f) {
  if (kind === "a" && !f)
    throw new TypeError("Private accessor was defined without a getter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver))
    throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}
function __classPrivateFieldSet(receiver, state, value, kind, f) {
  if (kind === "m")
    throw new TypeError("Private method is not writable");
  if (kind === "a" && !f)
    throw new TypeError("Private accessor was defined without a setter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver))
    throw new TypeError("Cannot write private member to an object whose class did not declare it");
  return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
}
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = /* @__PURE__ */ __name((iss, ctx) => {
    var _a, _b;
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message !== null && message !== void 0 ? message : ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: (_a = message !== null && message !== void 0 ? message : required_error) !== null && _a !== void 0 ? _a : ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: (_b = message !== null && message !== void 0 ? message : invalid_type_error) !== null && _b !== void 0 ? _b : ctx.defaultError };
  }, "customMap");
  return { errorMap: customMap, description };
}
function timeRegexSource(args) {
  let regex = `([01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d`;
  if (args.precision) {
    regex = `${regex}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    regex = `${regex}(\\.\\d+)?`;
  }
  return regex;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / Math.pow(10, decCount);
}
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
function custom(check, params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      var _a, _b;
      if (!check(data)) {
        const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
        const _fatal = (_b = (_a = p.fatal) !== null && _a !== void 0 ? _a : fatal) !== null && _b !== void 0 ? _b : true;
        const p2 = typeof p === "string" ? { message: p } : p;
        ctx.addIssue({ code: "custom", ...p2, fatal: _fatal });
      }
    });
  return ZodAny.create();
}
var util, objectUtil, ZodParsedType, getParsedType, ZodIssueCode, quotelessJson, ZodError, errorMap, overrideErrorMap, makeIssue, EMPTY_PATH, ParseStatus, INVALID, DIRTY, OK, isAborted, isDirty, isValid, isAsync, errorUtil, _ZodEnum_cache, _ZodNativeEnum_cache, ParseInputLazyPath, handleResult, ZodType, cuidRegex, cuid2Regex, ulidRegex, uuidRegex, nanoidRegex, durationRegex, emailRegex, _emojiRegex, emojiRegex, ipv4Regex, ipv6Regex, base64Regex, dateRegexSource, dateRegex, ZodString, ZodNumber, ZodBigInt, ZodBoolean, ZodDate, ZodSymbol, ZodUndefined, ZodNull, ZodAny, ZodUnknown, ZodNever, ZodVoid, ZodArray, ZodObject, ZodUnion, getDiscriminator, ZodDiscriminatedUnion, ZodIntersection, ZodTuple, ZodRecord, ZodMap, ZodSet, ZodFunction, ZodLazy, ZodLiteral, ZodEnum, ZodNativeEnum, ZodPromise, ZodEffects, ZodOptional, ZodNullable, ZodDefault, ZodCatch, ZodNaN, BRAND, ZodBranded, ZodPipeline, ZodReadonly, late, ZodFirstPartyTypeKind, instanceOfType, stringType, numberType, nanType, bigIntType, booleanType, dateType, symbolType, undefinedType, nullType, anyType, unknownType, neverType, voidType, arrayType, objectType, strictObjectType, unionType, discriminatedUnionType, intersectionType, tupleType, recordType, mapType, setType, functionType, lazyType, literalType, enumType, nativeEnumType, promiseType, effectsType, optionalType, nullableType, preprocessType, pipelineType, ostring, onumber, oboolean, coerce, NEVER, z;
var init_lib = __esm({
  "../node_modules/zod/lib/index.mjs"() {
    init_functionsRoutes_0_11906810989803773();
    (function(util2) {
      util2.assertEqual = (val) => val;
      function assertIs(_arg) {
      }
      __name(assertIs, "assertIs");
      util2.assertIs = assertIs;
      function assertNever(_x) {
        throw new Error();
      }
      __name(assertNever, "assertNever");
      util2.assertNever = assertNever;
      util2.arrayToEnum = (items) => {
        const obj = {};
        for (const item of items) {
          obj[item] = item;
        }
        return obj;
      };
      util2.getValidEnumValues = (obj) => {
        const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
        const filtered = {};
        for (const k of validKeys) {
          filtered[k] = obj[k];
        }
        return util2.objectValues(filtered);
      };
      util2.objectValues = (obj) => {
        return util2.objectKeys(obj).map(function(e) {
          return obj[e];
        });
      };
      util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
        const keys = [];
        for (const key in object) {
          if (Object.prototype.hasOwnProperty.call(object, key)) {
            keys.push(key);
          }
        }
        return keys;
      };
      util2.find = (arr, checker) => {
        for (const item of arr) {
          if (checker(item))
            return item;
        }
        return void 0;
      };
      util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && isFinite(val) && Math.floor(val) === val;
      function joinValues(array, separator = " | ") {
        return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
      }
      __name(joinValues, "joinValues");
      util2.joinValues = joinValues;
      util2.jsonStringifyReplacer = (_, value) => {
        if (typeof value === "bigint") {
          return value.toString();
        }
        return value;
      };
    })(util || (util = {}));
    (function(objectUtil2) {
      objectUtil2.mergeShapes = (first, second) => {
        return {
          ...first,
          ...second
          // second overwrites first
        };
      };
    })(objectUtil || (objectUtil = {}));
    ZodParsedType = util.arrayToEnum([
      "string",
      "nan",
      "number",
      "integer",
      "float",
      "boolean",
      "date",
      "bigint",
      "symbol",
      "function",
      "undefined",
      "null",
      "array",
      "object",
      "unknown",
      "promise",
      "void",
      "never",
      "map",
      "set"
    ]);
    getParsedType = /* @__PURE__ */ __name((data) => {
      const t = typeof data;
      switch (t) {
        case "undefined":
          return ZodParsedType.undefined;
        case "string":
          return ZodParsedType.string;
        case "number":
          return isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
        case "boolean":
          return ZodParsedType.boolean;
        case "function":
          return ZodParsedType.function;
        case "bigint":
          return ZodParsedType.bigint;
        case "symbol":
          return ZodParsedType.symbol;
        case "object":
          if (Array.isArray(data)) {
            return ZodParsedType.array;
          }
          if (data === null) {
            return ZodParsedType.null;
          }
          if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
            return ZodParsedType.promise;
          }
          if (typeof Map !== "undefined" && data instanceof Map) {
            return ZodParsedType.map;
          }
          if (typeof Set !== "undefined" && data instanceof Set) {
            return ZodParsedType.set;
          }
          if (typeof Date !== "undefined" && data instanceof Date) {
            return ZodParsedType.date;
          }
          return ZodParsedType.object;
        default:
          return ZodParsedType.unknown;
      }
    }, "getParsedType");
    ZodIssueCode = util.arrayToEnum([
      "invalid_type",
      "invalid_literal",
      "custom",
      "invalid_union",
      "invalid_union_discriminator",
      "invalid_enum_value",
      "unrecognized_keys",
      "invalid_arguments",
      "invalid_return_type",
      "invalid_date",
      "invalid_string",
      "too_small",
      "too_big",
      "invalid_intersection_types",
      "not_multiple_of",
      "not_finite"
    ]);
    quotelessJson = /* @__PURE__ */ __name((obj) => {
      const json2 = JSON.stringify(obj, null, 2);
      return json2.replace(/"([^"]+)":/g, "$1:");
    }, "quotelessJson");
    ZodError = class extends Error {
      constructor(issues) {
        super();
        this.issues = [];
        this.addIssue = (sub) => {
          this.issues = [...this.issues, sub];
        };
        this.addIssues = (subs = []) => {
          this.issues = [...this.issues, ...subs];
        };
        const actualProto = new.target.prototype;
        if (Object.setPrototypeOf) {
          Object.setPrototypeOf(this, actualProto);
        } else {
          this.__proto__ = actualProto;
        }
        this.name = "ZodError";
        this.issues = issues;
      }
      get errors() {
        return this.issues;
      }
      format(_mapper) {
        const mapper = _mapper || function(issue) {
          return issue.message;
        };
        const fieldErrors = { _errors: [] };
        const processError = /* @__PURE__ */ __name((error) => {
          for (const issue of error.issues) {
            if (issue.code === "invalid_union") {
              issue.unionErrors.map(processError);
            } else if (issue.code === "invalid_return_type") {
              processError(issue.returnTypeError);
            } else if (issue.code === "invalid_arguments") {
              processError(issue.argumentsError);
            } else if (issue.path.length === 0) {
              fieldErrors._errors.push(mapper(issue));
            } else {
              let curr = fieldErrors;
              let i = 0;
              while (i < issue.path.length) {
                const el = issue.path[i];
                const terminal = i === issue.path.length - 1;
                if (!terminal) {
                  curr[el] = curr[el] || { _errors: [] };
                } else {
                  curr[el] = curr[el] || { _errors: [] };
                  curr[el]._errors.push(mapper(issue));
                }
                curr = curr[el];
                i++;
              }
            }
          }
        }, "processError");
        processError(this);
        return fieldErrors;
      }
      static assert(value) {
        if (!(value instanceof ZodError)) {
          throw new Error(`Not a ZodError: ${value}`);
        }
      }
      toString() {
        return this.message;
      }
      get message() {
        return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
      }
      get isEmpty() {
        return this.issues.length === 0;
      }
      flatten(mapper = (issue) => issue.message) {
        const fieldErrors = {};
        const formErrors = [];
        for (const sub of this.issues) {
          if (sub.path.length > 0) {
            fieldErrors[sub.path[0]] = fieldErrors[sub.path[0]] || [];
            fieldErrors[sub.path[0]].push(mapper(sub));
          } else {
            formErrors.push(mapper(sub));
          }
        }
        return { formErrors, fieldErrors };
      }
      get formErrors() {
        return this.flatten();
      }
    };
    __name(ZodError, "ZodError");
    ZodError.create = (issues) => {
      const error = new ZodError(issues);
      return error;
    };
    errorMap = /* @__PURE__ */ __name((issue, _ctx) => {
      let message;
      switch (issue.code) {
        case ZodIssueCode.invalid_type:
          if (issue.received === ZodParsedType.undefined) {
            message = "Required";
          } else {
            message = `Expected ${issue.expected}, received ${issue.received}`;
          }
          break;
        case ZodIssueCode.invalid_literal:
          message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
          break;
        case ZodIssueCode.unrecognized_keys:
          message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
          break;
        case ZodIssueCode.invalid_union:
          message = `Invalid input`;
          break;
        case ZodIssueCode.invalid_union_discriminator:
          message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
          break;
        case ZodIssueCode.invalid_enum_value:
          message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
          break;
        case ZodIssueCode.invalid_arguments:
          message = `Invalid function arguments`;
          break;
        case ZodIssueCode.invalid_return_type:
          message = `Invalid function return type`;
          break;
        case ZodIssueCode.invalid_date:
          message = `Invalid date`;
          break;
        case ZodIssueCode.invalid_string:
          if (typeof issue.validation === "object") {
            if ("includes" in issue.validation) {
              message = `Invalid input: must include "${issue.validation.includes}"`;
              if (typeof issue.validation.position === "number") {
                message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
              }
            } else if ("startsWith" in issue.validation) {
              message = `Invalid input: must start with "${issue.validation.startsWith}"`;
            } else if ("endsWith" in issue.validation) {
              message = `Invalid input: must end with "${issue.validation.endsWith}"`;
            } else {
              util.assertNever(issue.validation);
            }
          } else if (issue.validation !== "regex") {
            message = `Invalid ${issue.validation}`;
          } else {
            message = "Invalid";
          }
          break;
        case ZodIssueCode.too_small:
          if (issue.type === "array")
            message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
          else if (issue.type === "string")
            message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
          else if (issue.type === "number")
            message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
          else if (issue.type === "date")
            message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
          else
            message = "Invalid input";
          break;
        case ZodIssueCode.too_big:
          if (issue.type === "array")
            message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
          else if (issue.type === "string")
            message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
          else if (issue.type === "number")
            message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
          else if (issue.type === "bigint")
            message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
          else if (issue.type === "date")
            message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
          else
            message = "Invalid input";
          break;
        case ZodIssueCode.custom:
          message = `Invalid input`;
          break;
        case ZodIssueCode.invalid_intersection_types:
          message = `Intersection results could not be merged`;
          break;
        case ZodIssueCode.not_multiple_of:
          message = `Number must be a multiple of ${issue.multipleOf}`;
          break;
        case ZodIssueCode.not_finite:
          message = "Number must be finite";
          break;
        default:
          message = _ctx.defaultError;
          util.assertNever(issue);
      }
      return { message };
    }, "errorMap");
    overrideErrorMap = errorMap;
    __name(setErrorMap, "setErrorMap");
    __name(getErrorMap, "getErrorMap");
    makeIssue = /* @__PURE__ */ __name((params) => {
      const { data, path, errorMaps, issueData } = params;
      const fullPath = [...path, ...issueData.path || []];
      const fullIssue = {
        ...issueData,
        path: fullPath
      };
      if (issueData.message !== void 0) {
        return {
          ...issueData,
          path: fullPath,
          message: issueData.message
        };
      }
      let errorMessage = "";
      const maps = errorMaps.filter((m) => !!m).slice().reverse();
      for (const map of maps) {
        errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
      }
      return {
        ...issueData,
        path: fullPath,
        message: errorMessage
      };
    }, "makeIssue");
    EMPTY_PATH = [];
    __name(addIssueToContext, "addIssueToContext");
    ParseStatus = class {
      constructor() {
        this.value = "valid";
      }
      dirty() {
        if (this.value === "valid")
          this.value = "dirty";
      }
      abort() {
        if (this.value !== "aborted")
          this.value = "aborted";
      }
      static mergeArray(status, results) {
        const arrayValue = [];
        for (const s of results) {
          if (s.status === "aborted")
            return INVALID;
          if (s.status === "dirty")
            status.dirty();
          arrayValue.push(s.value);
        }
        return { status: status.value, value: arrayValue };
      }
      static async mergeObjectAsync(status, pairs) {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value
          });
        }
        return ParseStatus.mergeObjectSync(status, syncPairs);
      }
      static mergeObjectSync(status, pairs) {
        const finalObject = {};
        for (const pair of pairs) {
          const { key, value } = pair;
          if (key.status === "aborted")
            return INVALID;
          if (value.status === "aborted")
            return INVALID;
          if (key.status === "dirty")
            status.dirty();
          if (value.status === "dirty")
            status.dirty();
          if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
            finalObject[key.value] = value.value;
          }
        }
        return { status: status.value, value: finalObject };
      }
    };
    __name(ParseStatus, "ParseStatus");
    INVALID = Object.freeze({
      status: "aborted"
    });
    DIRTY = /* @__PURE__ */ __name((value) => ({ status: "dirty", value }), "DIRTY");
    OK = /* @__PURE__ */ __name((value) => ({ status: "valid", value }), "OK");
    isAborted = /* @__PURE__ */ __name((x) => x.status === "aborted", "isAborted");
    isDirty = /* @__PURE__ */ __name((x) => x.status === "dirty", "isDirty");
    isValid = /* @__PURE__ */ __name((x) => x.status === "valid", "isValid");
    isAsync = /* @__PURE__ */ __name((x) => typeof Promise !== "undefined" && x instanceof Promise, "isAsync");
    __name(__classPrivateFieldGet, "__classPrivateFieldGet");
    __name(__classPrivateFieldSet, "__classPrivateFieldSet");
    (function(errorUtil2) {
      errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
      errorUtil2.toString = (message) => typeof message === "string" ? message : message === null || message === void 0 ? void 0 : message.message;
    })(errorUtil || (errorUtil = {}));
    ParseInputLazyPath = class {
      constructor(parent, value, path, key) {
        this._cachedPath = [];
        this.parent = parent;
        this.data = value;
        this._path = path;
        this._key = key;
      }
      get path() {
        if (!this._cachedPath.length) {
          if (this._key instanceof Array) {
            this._cachedPath.push(...this._path, ...this._key);
          } else {
            this._cachedPath.push(...this._path, this._key);
          }
        }
        return this._cachedPath;
      }
    };
    __name(ParseInputLazyPath, "ParseInputLazyPath");
    handleResult = /* @__PURE__ */ __name((ctx, result) => {
      if (isValid(result)) {
        return { success: true, data: result.value };
      } else {
        if (!ctx.common.issues.length) {
          throw new Error("Validation failed but no issues detected.");
        }
        return {
          success: false,
          get error() {
            if (this._error)
              return this._error;
            const error = new ZodError(ctx.common.issues);
            this._error = error;
            return this._error;
          }
        };
      }
    }, "handleResult");
    __name(processCreateParams, "processCreateParams");
    ZodType = class {
      constructor(def) {
        this.spa = this.safeParseAsync;
        this._def = def;
        this.parse = this.parse.bind(this);
        this.safeParse = this.safeParse.bind(this);
        this.parseAsync = this.parseAsync.bind(this);
        this.safeParseAsync = this.safeParseAsync.bind(this);
        this.spa = this.spa.bind(this);
        this.refine = this.refine.bind(this);
        this.refinement = this.refinement.bind(this);
        this.superRefine = this.superRefine.bind(this);
        this.optional = this.optional.bind(this);
        this.nullable = this.nullable.bind(this);
        this.nullish = this.nullish.bind(this);
        this.array = this.array.bind(this);
        this.promise = this.promise.bind(this);
        this.or = this.or.bind(this);
        this.and = this.and.bind(this);
        this.transform = this.transform.bind(this);
        this.brand = this.brand.bind(this);
        this.default = this.default.bind(this);
        this.catch = this.catch.bind(this);
        this.describe = this.describe.bind(this);
        this.pipe = this.pipe.bind(this);
        this.readonly = this.readonly.bind(this);
        this.isNullable = this.isNullable.bind(this);
        this.isOptional = this.isOptional.bind(this);
      }
      get description() {
        return this._def.description;
      }
      _getType(input) {
        return getParsedType(input.data);
      }
      _getOrReturnCtx(input, ctx) {
        return ctx || {
          common: input.parent.common,
          data: input.data,
          parsedType: getParsedType(input.data),
          schemaErrorMap: this._def.errorMap,
          path: input.path,
          parent: input.parent
        };
      }
      _processInputParams(input) {
        return {
          status: new ParseStatus(),
          ctx: {
            common: input.parent.common,
            data: input.data,
            parsedType: getParsedType(input.data),
            schemaErrorMap: this._def.errorMap,
            path: input.path,
            parent: input.parent
          }
        };
      }
      _parseSync(input) {
        const result = this._parse(input);
        if (isAsync(result)) {
          throw new Error("Synchronous parse encountered promise.");
        }
        return result;
      }
      _parseAsync(input) {
        const result = this._parse(input);
        return Promise.resolve(result);
      }
      parse(data, params) {
        const result = this.safeParse(data, params);
        if (result.success)
          return result.data;
        throw result.error;
      }
      safeParse(data, params) {
        var _a;
        const ctx = {
          common: {
            issues: [],
            async: (_a = params === null || params === void 0 ? void 0 : params.async) !== null && _a !== void 0 ? _a : false,
            contextualErrorMap: params === null || params === void 0 ? void 0 : params.errorMap
          },
          path: (params === null || params === void 0 ? void 0 : params.path) || [],
          schemaErrorMap: this._def.errorMap,
          parent: null,
          data,
          parsedType: getParsedType(data)
        };
        const result = this._parseSync({ data, path: ctx.path, parent: ctx });
        return handleResult(ctx, result);
      }
      async parseAsync(data, params) {
        const result = await this.safeParseAsync(data, params);
        if (result.success)
          return result.data;
        throw result.error;
      }
      async safeParseAsync(data, params) {
        const ctx = {
          common: {
            issues: [],
            contextualErrorMap: params === null || params === void 0 ? void 0 : params.errorMap,
            async: true
          },
          path: (params === null || params === void 0 ? void 0 : params.path) || [],
          schemaErrorMap: this._def.errorMap,
          parent: null,
          data,
          parsedType: getParsedType(data)
        };
        const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
        const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
        return handleResult(ctx, result);
      }
      refine(check, message) {
        const getIssueProperties = /* @__PURE__ */ __name((val) => {
          if (typeof message === "string" || typeof message === "undefined") {
            return { message };
          } else if (typeof message === "function") {
            return message(val);
          } else {
            return message;
          }
        }, "getIssueProperties");
        return this._refinement((val, ctx) => {
          const result = check(val);
          const setError = /* @__PURE__ */ __name(() => ctx.addIssue({
            code: ZodIssueCode.custom,
            ...getIssueProperties(val)
          }), "setError");
          if (typeof Promise !== "undefined" && result instanceof Promise) {
            return result.then((data) => {
              if (!data) {
                setError();
                return false;
              } else {
                return true;
              }
            });
          }
          if (!result) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      refinement(check, refinementData) {
        return this._refinement((val, ctx) => {
          if (!check(val)) {
            ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
            return false;
          } else {
            return true;
          }
        });
      }
      _refinement(refinement) {
        return new ZodEffects({
          schema: this,
          typeName: ZodFirstPartyTypeKind.ZodEffects,
          effect: { type: "refinement", refinement }
        });
      }
      superRefine(refinement) {
        return this._refinement(refinement);
      }
      optional() {
        return ZodOptional.create(this, this._def);
      }
      nullable() {
        return ZodNullable.create(this, this._def);
      }
      nullish() {
        return this.nullable().optional();
      }
      array() {
        return ZodArray.create(this, this._def);
      }
      promise() {
        return ZodPromise.create(this, this._def);
      }
      or(option) {
        return ZodUnion.create([this, option], this._def);
      }
      and(incoming) {
        return ZodIntersection.create(this, incoming, this._def);
      }
      transform(transform) {
        return new ZodEffects({
          ...processCreateParams(this._def),
          schema: this,
          typeName: ZodFirstPartyTypeKind.ZodEffects,
          effect: { type: "transform", transform }
        });
      }
      default(def) {
        const defaultValueFunc = typeof def === "function" ? def : () => def;
        return new ZodDefault({
          ...processCreateParams(this._def),
          innerType: this,
          defaultValue: defaultValueFunc,
          typeName: ZodFirstPartyTypeKind.ZodDefault
        });
      }
      brand() {
        return new ZodBranded({
          typeName: ZodFirstPartyTypeKind.ZodBranded,
          type: this,
          ...processCreateParams(this._def)
        });
      }
      catch(def) {
        const catchValueFunc = typeof def === "function" ? def : () => def;
        return new ZodCatch({
          ...processCreateParams(this._def),
          innerType: this,
          catchValue: catchValueFunc,
          typeName: ZodFirstPartyTypeKind.ZodCatch
        });
      }
      describe(description) {
        const This = this.constructor;
        return new This({
          ...this._def,
          description
        });
      }
      pipe(target) {
        return ZodPipeline.create(this, target);
      }
      readonly() {
        return ZodReadonly.create(this);
      }
      isOptional() {
        return this.safeParse(void 0).success;
      }
      isNullable() {
        return this.safeParse(null).success;
      }
    };
    __name(ZodType, "ZodType");
    cuidRegex = /^c[^\s-]{8,}$/i;
    cuid2Regex = /^[0-9a-z]+$/;
    ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/;
    uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
    nanoidRegex = /^[a-z0-9_-]{21}$/i;
    durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
    emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
    _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
    ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
    ipv6Regex = /^(([a-f0-9]{1,4}:){7}|::([a-f0-9]{1,4}:){0,6}|([a-f0-9]{1,4}:){1}:([a-f0-9]{1,4}:){0,5}|([a-f0-9]{1,4}:){2}:([a-f0-9]{1,4}:){0,4}|([a-f0-9]{1,4}:){3}:([a-f0-9]{1,4}:){0,3}|([a-f0-9]{1,4}:){4}:([a-f0-9]{1,4}:){0,2}|([a-f0-9]{1,4}:){5}:([a-f0-9]{1,4}:){0,1})([a-f0-9]{1,4}|(((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2}))\.){3}((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2})))$/;
    base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
    dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
    dateRegex = new RegExp(`^${dateRegexSource}$`);
    __name(timeRegexSource, "timeRegexSource");
    __name(timeRegex, "timeRegex");
    __name(datetimeRegex, "datetimeRegex");
    __name(isValidIP, "isValidIP");
    ZodString = class extends ZodType {
      _parse(input) {
        if (this._def.coerce) {
          input.data = String(input.data);
        }
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.string) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.string,
            received: ctx2.parsedType
          });
          return INVALID;
        }
        const status = new ParseStatus();
        let ctx = void 0;
        for (const check of this._def.checks) {
          if (check.kind === "min") {
            if (input.data.length < check.value) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                minimum: check.value,
                type: "string",
                inclusive: true,
                exact: false,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "max") {
            if (input.data.length > check.value) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                maximum: check.value,
                type: "string",
                inclusive: true,
                exact: false,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "length") {
            const tooBig = input.data.length > check.value;
            const tooSmall = input.data.length < check.value;
            if (tooBig || tooSmall) {
              ctx = this._getOrReturnCtx(input, ctx);
              if (tooBig) {
                addIssueToContext(ctx, {
                  code: ZodIssueCode.too_big,
                  maximum: check.value,
                  type: "string",
                  inclusive: true,
                  exact: true,
                  message: check.message
                });
              } else if (tooSmall) {
                addIssueToContext(ctx, {
                  code: ZodIssueCode.too_small,
                  minimum: check.value,
                  type: "string",
                  inclusive: true,
                  exact: true,
                  message: check.message
                });
              }
              status.dirty();
            }
          } else if (check.kind === "email") {
            if (!emailRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "email",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "emoji") {
            if (!emojiRegex) {
              emojiRegex = new RegExp(_emojiRegex, "u");
            }
            if (!emojiRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "emoji",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "uuid") {
            if (!uuidRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "uuid",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "nanoid") {
            if (!nanoidRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "nanoid",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "cuid") {
            if (!cuidRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "cuid",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "cuid2") {
            if (!cuid2Regex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "cuid2",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "ulid") {
            if (!ulidRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "ulid",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "url") {
            try {
              new URL(input.data);
            } catch (_a) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "url",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "regex") {
            check.regex.lastIndex = 0;
            const testResult = check.regex.test(input.data);
            if (!testResult) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "regex",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "trim") {
            input.data = input.data.trim();
          } else if (check.kind === "includes") {
            if (!input.data.includes(check.value, check.position)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: { includes: check.value, position: check.position },
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "toLowerCase") {
            input.data = input.data.toLowerCase();
          } else if (check.kind === "toUpperCase") {
            input.data = input.data.toUpperCase();
          } else if (check.kind === "startsWith") {
            if (!input.data.startsWith(check.value)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: { startsWith: check.value },
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "endsWith") {
            if (!input.data.endsWith(check.value)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: { endsWith: check.value },
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "datetime") {
            const regex = datetimeRegex(check);
            if (!regex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: "datetime",
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "date") {
            const regex = dateRegex;
            if (!regex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: "date",
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "time") {
            const regex = timeRegex(check);
            if (!regex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_string,
                validation: "time",
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "duration") {
            if (!durationRegex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "duration",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "ip") {
            if (!isValidIP(input.data, check.version)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "ip",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "base64") {
            if (!base64Regex.test(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                validation: "base64",
                code: ZodIssueCode.invalid_string,
                message: check.message
              });
              status.dirty();
            }
          } else {
            util.assertNever(check);
          }
        }
        return { status: status.value, value: input.data };
      }
      _regex(regex, validation, message) {
        return this.refinement((data) => regex.test(data), {
          validation,
          code: ZodIssueCode.invalid_string,
          ...errorUtil.errToObj(message)
        });
      }
      _addCheck(check) {
        return new ZodString({
          ...this._def,
          checks: [...this._def.checks, check]
        });
      }
      email(message) {
        return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
      }
      url(message) {
        return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
      }
      emoji(message) {
        return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
      }
      uuid(message) {
        return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
      }
      nanoid(message) {
        return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
      }
      cuid(message) {
        return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
      }
      cuid2(message) {
        return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
      }
      ulid(message) {
        return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
      }
      base64(message) {
        return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
      }
      ip(options) {
        return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
      }
      datetime(options) {
        var _a, _b;
        if (typeof options === "string") {
          return this._addCheck({
            kind: "datetime",
            precision: null,
            offset: false,
            local: false,
            message: options
          });
        }
        return this._addCheck({
          kind: "datetime",
          precision: typeof (options === null || options === void 0 ? void 0 : options.precision) === "undefined" ? null : options === null || options === void 0 ? void 0 : options.precision,
          offset: (_a = options === null || options === void 0 ? void 0 : options.offset) !== null && _a !== void 0 ? _a : false,
          local: (_b = options === null || options === void 0 ? void 0 : options.local) !== null && _b !== void 0 ? _b : false,
          ...errorUtil.errToObj(options === null || options === void 0 ? void 0 : options.message)
        });
      }
      date(message) {
        return this._addCheck({ kind: "date", message });
      }
      time(options) {
        if (typeof options === "string") {
          return this._addCheck({
            kind: "time",
            precision: null,
            message: options
          });
        }
        return this._addCheck({
          kind: "time",
          precision: typeof (options === null || options === void 0 ? void 0 : options.precision) === "undefined" ? null : options === null || options === void 0 ? void 0 : options.precision,
          ...errorUtil.errToObj(options === null || options === void 0 ? void 0 : options.message)
        });
      }
      duration(message) {
        return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
      }
      regex(regex, message) {
        return this._addCheck({
          kind: "regex",
          regex,
          ...errorUtil.errToObj(message)
        });
      }
      includes(value, options) {
        return this._addCheck({
          kind: "includes",
          value,
          position: options === null || options === void 0 ? void 0 : options.position,
          ...errorUtil.errToObj(options === null || options === void 0 ? void 0 : options.message)
        });
      }
      startsWith(value, message) {
        return this._addCheck({
          kind: "startsWith",
          value,
          ...errorUtil.errToObj(message)
        });
      }
      endsWith(value, message) {
        return this._addCheck({
          kind: "endsWith",
          value,
          ...errorUtil.errToObj(message)
        });
      }
      min(minLength, message) {
        return this._addCheck({
          kind: "min",
          value: minLength,
          ...errorUtil.errToObj(message)
        });
      }
      max(maxLength, message) {
        return this._addCheck({
          kind: "max",
          value: maxLength,
          ...errorUtil.errToObj(message)
        });
      }
      length(len, message) {
        return this._addCheck({
          kind: "length",
          value: len,
          ...errorUtil.errToObj(message)
        });
      }
      /**
       * @deprecated Use z.string().min(1) instead.
       * @see {@link ZodString.min}
       */
      nonempty(message) {
        return this.min(1, errorUtil.errToObj(message));
      }
      trim() {
        return new ZodString({
          ...this._def,
          checks: [...this._def.checks, { kind: "trim" }]
        });
      }
      toLowerCase() {
        return new ZodString({
          ...this._def,
          checks: [...this._def.checks, { kind: "toLowerCase" }]
        });
      }
      toUpperCase() {
        return new ZodString({
          ...this._def,
          checks: [...this._def.checks, { kind: "toUpperCase" }]
        });
      }
      get isDatetime() {
        return !!this._def.checks.find((ch) => ch.kind === "datetime");
      }
      get isDate() {
        return !!this._def.checks.find((ch) => ch.kind === "date");
      }
      get isTime() {
        return !!this._def.checks.find((ch) => ch.kind === "time");
      }
      get isDuration() {
        return !!this._def.checks.find((ch) => ch.kind === "duration");
      }
      get isEmail() {
        return !!this._def.checks.find((ch) => ch.kind === "email");
      }
      get isURL() {
        return !!this._def.checks.find((ch) => ch.kind === "url");
      }
      get isEmoji() {
        return !!this._def.checks.find((ch) => ch.kind === "emoji");
      }
      get isUUID() {
        return !!this._def.checks.find((ch) => ch.kind === "uuid");
      }
      get isNANOID() {
        return !!this._def.checks.find((ch) => ch.kind === "nanoid");
      }
      get isCUID() {
        return !!this._def.checks.find((ch) => ch.kind === "cuid");
      }
      get isCUID2() {
        return !!this._def.checks.find((ch) => ch.kind === "cuid2");
      }
      get isULID() {
        return !!this._def.checks.find((ch) => ch.kind === "ulid");
      }
      get isIP() {
        return !!this._def.checks.find((ch) => ch.kind === "ip");
      }
      get isBase64() {
        return !!this._def.checks.find((ch) => ch.kind === "base64");
      }
      get minLength() {
        let min = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "min") {
            if (min === null || ch.value > min)
              min = ch.value;
          }
        }
        return min;
      }
      get maxLength() {
        let max = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "max") {
            if (max === null || ch.value < max)
              max = ch.value;
          }
        }
        return max;
      }
    };
    __name(ZodString, "ZodString");
    ZodString.create = (params) => {
      var _a;
      return new ZodString({
        checks: [],
        typeName: ZodFirstPartyTypeKind.ZodString,
        coerce: (_a = params === null || params === void 0 ? void 0 : params.coerce) !== null && _a !== void 0 ? _a : false,
        ...processCreateParams(params)
      });
    };
    __name(floatSafeRemainder, "floatSafeRemainder");
    ZodNumber = class extends ZodType {
      constructor() {
        super(...arguments);
        this.min = this.gte;
        this.max = this.lte;
        this.step = this.multipleOf;
      }
      _parse(input) {
        if (this._def.coerce) {
          input.data = Number(input.data);
        }
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.number) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.number,
            received: ctx2.parsedType
          });
          return INVALID;
        }
        let ctx = void 0;
        const status = new ParseStatus();
        for (const check of this._def.checks) {
          if (check.kind === "int") {
            if (!util.isInteger(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.invalid_type,
                expected: "integer",
                received: "float",
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "min") {
            const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
            if (tooSmall) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                minimum: check.value,
                type: "number",
                inclusive: check.inclusive,
                exact: false,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "max") {
            const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
            if (tooBig) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                maximum: check.value,
                type: "number",
                inclusive: check.inclusive,
                exact: false,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "multipleOf") {
            if (floatSafeRemainder(input.data, check.value) !== 0) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.not_multiple_of,
                multipleOf: check.value,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "finite") {
            if (!Number.isFinite(input.data)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.not_finite,
                message: check.message
              });
              status.dirty();
            }
          } else {
            util.assertNever(check);
          }
        }
        return { status: status.value, value: input.data };
      }
      gte(value, message) {
        return this.setLimit("min", value, true, errorUtil.toString(message));
      }
      gt(value, message) {
        return this.setLimit("min", value, false, errorUtil.toString(message));
      }
      lte(value, message) {
        return this.setLimit("max", value, true, errorUtil.toString(message));
      }
      lt(value, message) {
        return this.setLimit("max", value, false, errorUtil.toString(message));
      }
      setLimit(kind, value, inclusive, message) {
        return new ZodNumber({
          ...this._def,
          checks: [
            ...this._def.checks,
            {
              kind,
              value,
              inclusive,
              message: errorUtil.toString(message)
            }
          ]
        });
      }
      _addCheck(check) {
        return new ZodNumber({
          ...this._def,
          checks: [...this._def.checks, check]
        });
      }
      int(message) {
        return this._addCheck({
          kind: "int",
          message: errorUtil.toString(message)
        });
      }
      positive(message) {
        return this._addCheck({
          kind: "min",
          value: 0,
          inclusive: false,
          message: errorUtil.toString(message)
        });
      }
      negative(message) {
        return this._addCheck({
          kind: "max",
          value: 0,
          inclusive: false,
          message: errorUtil.toString(message)
        });
      }
      nonpositive(message) {
        return this._addCheck({
          kind: "max",
          value: 0,
          inclusive: true,
          message: errorUtil.toString(message)
        });
      }
      nonnegative(message) {
        return this._addCheck({
          kind: "min",
          value: 0,
          inclusive: true,
          message: errorUtil.toString(message)
        });
      }
      multipleOf(value, message) {
        return this._addCheck({
          kind: "multipleOf",
          value,
          message: errorUtil.toString(message)
        });
      }
      finite(message) {
        return this._addCheck({
          kind: "finite",
          message: errorUtil.toString(message)
        });
      }
      safe(message) {
        return this._addCheck({
          kind: "min",
          inclusive: true,
          value: Number.MIN_SAFE_INTEGER,
          message: errorUtil.toString(message)
        })._addCheck({
          kind: "max",
          inclusive: true,
          value: Number.MAX_SAFE_INTEGER,
          message: errorUtil.toString(message)
        });
      }
      get minValue() {
        let min = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "min") {
            if (min === null || ch.value > min)
              min = ch.value;
          }
        }
        return min;
      }
      get maxValue() {
        let max = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "max") {
            if (max === null || ch.value < max)
              max = ch.value;
          }
        }
        return max;
      }
      get isInt() {
        return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
      }
      get isFinite() {
        let max = null, min = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
            return true;
          } else if (ch.kind === "min") {
            if (min === null || ch.value > min)
              min = ch.value;
          } else if (ch.kind === "max") {
            if (max === null || ch.value < max)
              max = ch.value;
          }
        }
        return Number.isFinite(min) && Number.isFinite(max);
      }
    };
    __name(ZodNumber, "ZodNumber");
    ZodNumber.create = (params) => {
      return new ZodNumber({
        checks: [],
        typeName: ZodFirstPartyTypeKind.ZodNumber,
        coerce: (params === null || params === void 0 ? void 0 : params.coerce) || false,
        ...processCreateParams(params)
      });
    };
    ZodBigInt = class extends ZodType {
      constructor() {
        super(...arguments);
        this.min = this.gte;
        this.max = this.lte;
      }
      _parse(input) {
        if (this._def.coerce) {
          input.data = BigInt(input.data);
        }
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.bigint) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.bigint,
            received: ctx2.parsedType
          });
          return INVALID;
        }
        let ctx = void 0;
        const status = new ParseStatus();
        for (const check of this._def.checks) {
          if (check.kind === "min") {
            const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
            if (tooSmall) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                type: "bigint",
                minimum: check.value,
                inclusive: check.inclusive,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "max") {
            const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
            if (tooBig) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                type: "bigint",
                maximum: check.value,
                inclusive: check.inclusive,
                message: check.message
              });
              status.dirty();
            }
          } else if (check.kind === "multipleOf") {
            if (input.data % check.value !== BigInt(0)) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.not_multiple_of,
                multipleOf: check.value,
                message: check.message
              });
              status.dirty();
            }
          } else {
            util.assertNever(check);
          }
        }
        return { status: status.value, value: input.data };
      }
      gte(value, message) {
        return this.setLimit("min", value, true, errorUtil.toString(message));
      }
      gt(value, message) {
        return this.setLimit("min", value, false, errorUtil.toString(message));
      }
      lte(value, message) {
        return this.setLimit("max", value, true, errorUtil.toString(message));
      }
      lt(value, message) {
        return this.setLimit("max", value, false, errorUtil.toString(message));
      }
      setLimit(kind, value, inclusive, message) {
        return new ZodBigInt({
          ...this._def,
          checks: [
            ...this._def.checks,
            {
              kind,
              value,
              inclusive,
              message: errorUtil.toString(message)
            }
          ]
        });
      }
      _addCheck(check) {
        return new ZodBigInt({
          ...this._def,
          checks: [...this._def.checks, check]
        });
      }
      positive(message) {
        return this._addCheck({
          kind: "min",
          value: BigInt(0),
          inclusive: false,
          message: errorUtil.toString(message)
        });
      }
      negative(message) {
        return this._addCheck({
          kind: "max",
          value: BigInt(0),
          inclusive: false,
          message: errorUtil.toString(message)
        });
      }
      nonpositive(message) {
        return this._addCheck({
          kind: "max",
          value: BigInt(0),
          inclusive: true,
          message: errorUtil.toString(message)
        });
      }
      nonnegative(message) {
        return this._addCheck({
          kind: "min",
          value: BigInt(0),
          inclusive: true,
          message: errorUtil.toString(message)
        });
      }
      multipleOf(value, message) {
        return this._addCheck({
          kind: "multipleOf",
          value,
          message: errorUtil.toString(message)
        });
      }
      get minValue() {
        let min = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "min") {
            if (min === null || ch.value > min)
              min = ch.value;
          }
        }
        return min;
      }
      get maxValue() {
        let max = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "max") {
            if (max === null || ch.value < max)
              max = ch.value;
          }
        }
        return max;
      }
    };
    __name(ZodBigInt, "ZodBigInt");
    ZodBigInt.create = (params) => {
      var _a;
      return new ZodBigInt({
        checks: [],
        typeName: ZodFirstPartyTypeKind.ZodBigInt,
        coerce: (_a = params === null || params === void 0 ? void 0 : params.coerce) !== null && _a !== void 0 ? _a : false,
        ...processCreateParams(params)
      });
    };
    ZodBoolean = class extends ZodType {
      _parse(input) {
        if (this._def.coerce) {
          input.data = Boolean(input.data);
        }
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.boolean) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.boolean,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return OK(input.data);
      }
    };
    __name(ZodBoolean, "ZodBoolean");
    ZodBoolean.create = (params) => {
      return new ZodBoolean({
        typeName: ZodFirstPartyTypeKind.ZodBoolean,
        coerce: (params === null || params === void 0 ? void 0 : params.coerce) || false,
        ...processCreateParams(params)
      });
    };
    ZodDate = class extends ZodType {
      _parse(input) {
        if (this._def.coerce) {
          input.data = new Date(input.data);
        }
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.date) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.date,
            received: ctx2.parsedType
          });
          return INVALID;
        }
        if (isNaN(input.data.getTime())) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_date
          });
          return INVALID;
        }
        const status = new ParseStatus();
        let ctx = void 0;
        for (const check of this._def.checks) {
          if (check.kind === "min") {
            if (input.data.getTime() < check.value) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_small,
                message: check.message,
                inclusive: true,
                exact: false,
                minimum: check.value,
                type: "date"
              });
              status.dirty();
            }
          } else if (check.kind === "max") {
            if (input.data.getTime() > check.value) {
              ctx = this._getOrReturnCtx(input, ctx);
              addIssueToContext(ctx, {
                code: ZodIssueCode.too_big,
                message: check.message,
                inclusive: true,
                exact: false,
                maximum: check.value,
                type: "date"
              });
              status.dirty();
            }
          } else {
            util.assertNever(check);
          }
        }
        return {
          status: status.value,
          value: new Date(input.data.getTime())
        };
      }
      _addCheck(check) {
        return new ZodDate({
          ...this._def,
          checks: [...this._def.checks, check]
        });
      }
      min(minDate, message) {
        return this._addCheck({
          kind: "min",
          value: minDate.getTime(),
          message: errorUtil.toString(message)
        });
      }
      max(maxDate, message) {
        return this._addCheck({
          kind: "max",
          value: maxDate.getTime(),
          message: errorUtil.toString(message)
        });
      }
      get minDate() {
        let min = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "min") {
            if (min === null || ch.value > min)
              min = ch.value;
          }
        }
        return min != null ? new Date(min) : null;
      }
      get maxDate() {
        let max = null;
        for (const ch of this._def.checks) {
          if (ch.kind === "max") {
            if (max === null || ch.value < max)
              max = ch.value;
          }
        }
        return max != null ? new Date(max) : null;
      }
    };
    __name(ZodDate, "ZodDate");
    ZodDate.create = (params) => {
      return new ZodDate({
        checks: [],
        coerce: (params === null || params === void 0 ? void 0 : params.coerce) || false,
        typeName: ZodFirstPartyTypeKind.ZodDate,
        ...processCreateParams(params)
      });
    };
    ZodSymbol = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.symbol) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.symbol,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return OK(input.data);
      }
    };
    __name(ZodSymbol, "ZodSymbol");
    ZodSymbol.create = (params) => {
      return new ZodSymbol({
        typeName: ZodFirstPartyTypeKind.ZodSymbol,
        ...processCreateParams(params)
      });
    };
    ZodUndefined = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.undefined) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.undefined,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return OK(input.data);
      }
    };
    __name(ZodUndefined, "ZodUndefined");
    ZodUndefined.create = (params) => {
      return new ZodUndefined({
        typeName: ZodFirstPartyTypeKind.ZodUndefined,
        ...processCreateParams(params)
      });
    };
    ZodNull = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.null) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.null,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return OK(input.data);
      }
    };
    __name(ZodNull, "ZodNull");
    ZodNull.create = (params) => {
      return new ZodNull({
        typeName: ZodFirstPartyTypeKind.ZodNull,
        ...processCreateParams(params)
      });
    };
    ZodAny = class extends ZodType {
      constructor() {
        super(...arguments);
        this._any = true;
      }
      _parse(input) {
        return OK(input.data);
      }
    };
    __name(ZodAny, "ZodAny");
    ZodAny.create = (params) => {
      return new ZodAny({
        typeName: ZodFirstPartyTypeKind.ZodAny,
        ...processCreateParams(params)
      });
    };
    ZodUnknown = class extends ZodType {
      constructor() {
        super(...arguments);
        this._unknown = true;
      }
      _parse(input) {
        return OK(input.data);
      }
    };
    __name(ZodUnknown, "ZodUnknown");
    ZodUnknown.create = (params) => {
      return new ZodUnknown({
        typeName: ZodFirstPartyTypeKind.ZodUnknown,
        ...processCreateParams(params)
      });
    };
    ZodNever = class extends ZodType {
      _parse(input) {
        const ctx = this._getOrReturnCtx(input);
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_type,
          expected: ZodParsedType.never,
          received: ctx.parsedType
        });
        return INVALID;
      }
    };
    __name(ZodNever, "ZodNever");
    ZodNever.create = (params) => {
      return new ZodNever({
        typeName: ZodFirstPartyTypeKind.ZodNever,
        ...processCreateParams(params)
      });
    };
    ZodVoid = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.undefined) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.void,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return OK(input.data);
      }
    };
    __name(ZodVoid, "ZodVoid");
    ZodVoid.create = (params) => {
      return new ZodVoid({
        typeName: ZodFirstPartyTypeKind.ZodVoid,
        ...processCreateParams(params)
      });
    };
    ZodArray = class extends ZodType {
      _parse(input) {
        const { ctx, status } = this._processInputParams(input);
        const def = this._def;
        if (ctx.parsedType !== ZodParsedType.array) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.array,
            received: ctx.parsedType
          });
          return INVALID;
        }
        if (def.exactLength !== null) {
          const tooBig = ctx.data.length > def.exactLength.value;
          const tooSmall = ctx.data.length < def.exactLength.value;
          if (tooBig || tooSmall) {
            addIssueToContext(ctx, {
              code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
              minimum: tooSmall ? def.exactLength.value : void 0,
              maximum: tooBig ? def.exactLength.value : void 0,
              type: "array",
              inclusive: true,
              exact: true,
              message: def.exactLength.message
            });
            status.dirty();
          }
        }
        if (def.minLength !== null) {
          if (ctx.data.length < def.minLength.value) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: def.minLength.value,
              type: "array",
              inclusive: true,
              exact: false,
              message: def.minLength.message
            });
            status.dirty();
          }
        }
        if (def.maxLength !== null) {
          if (ctx.data.length > def.maxLength.value) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: def.maxLength.value,
              type: "array",
              inclusive: true,
              exact: false,
              message: def.maxLength.message
            });
            status.dirty();
          }
        }
        if (ctx.common.async) {
          return Promise.all([...ctx.data].map((item, i) => {
            return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
          })).then((result2) => {
            return ParseStatus.mergeArray(status, result2);
          });
        }
        const result = [...ctx.data].map((item, i) => {
          return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
        });
        return ParseStatus.mergeArray(status, result);
      }
      get element() {
        return this._def.type;
      }
      min(minLength, message) {
        return new ZodArray({
          ...this._def,
          minLength: { value: minLength, message: errorUtil.toString(message) }
        });
      }
      max(maxLength, message) {
        return new ZodArray({
          ...this._def,
          maxLength: { value: maxLength, message: errorUtil.toString(message) }
        });
      }
      length(len, message) {
        return new ZodArray({
          ...this._def,
          exactLength: { value: len, message: errorUtil.toString(message) }
        });
      }
      nonempty(message) {
        return this.min(1, message);
      }
    };
    __name(ZodArray, "ZodArray");
    ZodArray.create = (schema, params) => {
      return new ZodArray({
        type: schema,
        minLength: null,
        maxLength: null,
        exactLength: null,
        typeName: ZodFirstPartyTypeKind.ZodArray,
        ...processCreateParams(params)
      });
    };
    __name(deepPartialify, "deepPartialify");
    ZodObject = class extends ZodType {
      constructor() {
        super(...arguments);
        this._cached = null;
        this.nonstrict = this.passthrough;
        this.augment = this.extend;
      }
      _getCached() {
        if (this._cached !== null)
          return this._cached;
        const shape = this._def.shape();
        const keys = util.objectKeys(shape);
        return this._cached = { shape, keys };
      }
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.object) {
          const ctx2 = this._getOrReturnCtx(input);
          addIssueToContext(ctx2, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.object,
            received: ctx2.parsedType
          });
          return INVALID;
        }
        const { status, ctx } = this._processInputParams(input);
        const { shape, keys: shapeKeys } = this._getCached();
        const extraKeys = [];
        if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
          for (const key in ctx.data) {
            if (!shapeKeys.includes(key)) {
              extraKeys.push(key);
            }
          }
        }
        const pairs = [];
        for (const key of shapeKeys) {
          const keyValidator = shape[key];
          const value = ctx.data[key];
          pairs.push({
            key: { status: "valid", value: key },
            value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
            alwaysSet: key in ctx.data
          });
        }
        if (this._def.catchall instanceof ZodNever) {
          const unknownKeys = this._def.unknownKeys;
          if (unknownKeys === "passthrough") {
            for (const key of extraKeys) {
              pairs.push({
                key: { status: "valid", value: key },
                value: { status: "valid", value: ctx.data[key] }
              });
            }
          } else if (unknownKeys === "strict") {
            if (extraKeys.length > 0) {
              addIssueToContext(ctx, {
                code: ZodIssueCode.unrecognized_keys,
                keys: extraKeys
              });
              status.dirty();
            }
          } else if (unknownKeys === "strip")
            ;
          else {
            throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
          }
        } else {
          const catchall = this._def.catchall;
          for (const key of extraKeys) {
            const value = ctx.data[key];
            pairs.push({
              key: { status: "valid", value: key },
              value: catchall._parse(
                new ParseInputLazyPath(ctx, value, ctx.path, key)
                //, ctx.child(key), value, getParsedType(value)
              ),
              alwaysSet: key in ctx.data
            });
          }
        }
        if (ctx.common.async) {
          return Promise.resolve().then(async () => {
            const syncPairs = [];
            for (const pair of pairs) {
              const key = await pair.key;
              const value = await pair.value;
              syncPairs.push({
                key,
                value,
                alwaysSet: pair.alwaysSet
              });
            }
            return syncPairs;
          }).then((syncPairs) => {
            return ParseStatus.mergeObjectSync(status, syncPairs);
          });
        } else {
          return ParseStatus.mergeObjectSync(status, pairs);
        }
      }
      get shape() {
        return this._def.shape();
      }
      strict(message) {
        errorUtil.errToObj;
        return new ZodObject({
          ...this._def,
          unknownKeys: "strict",
          ...message !== void 0 ? {
            errorMap: (issue, ctx) => {
              var _a, _b, _c, _d;
              const defaultError = (_c = (_b = (_a = this._def).errorMap) === null || _b === void 0 ? void 0 : _b.call(_a, issue, ctx).message) !== null && _c !== void 0 ? _c : ctx.defaultError;
              if (issue.code === "unrecognized_keys")
                return {
                  message: (_d = errorUtil.errToObj(message).message) !== null && _d !== void 0 ? _d : defaultError
                };
              return {
                message: defaultError
              };
            }
          } : {}
        });
      }
      strip() {
        return new ZodObject({
          ...this._def,
          unknownKeys: "strip"
        });
      }
      passthrough() {
        return new ZodObject({
          ...this._def,
          unknownKeys: "passthrough"
        });
      }
      // const AugmentFactory =
      //   <Def extends ZodObjectDef>(def: Def) =>
      //   <Augmentation extends ZodRawShape>(
      //     augmentation: Augmentation
      //   ): ZodObject<
      //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
      //     Def["unknownKeys"],
      //     Def["catchall"]
      //   > => {
      //     return new ZodObject({
      //       ...def,
      //       shape: () => ({
      //         ...def.shape(),
      //         ...augmentation,
      //       }),
      //     }) as any;
      //   };
      extend(augmentation) {
        return new ZodObject({
          ...this._def,
          shape: () => ({
            ...this._def.shape(),
            ...augmentation
          })
        });
      }
      /**
       * Prior to zod@1.0.12 there was a bug in the
       * inferred type of merged objects. Please
       * upgrade if you are experiencing issues.
       */
      merge(merging) {
        const merged = new ZodObject({
          unknownKeys: merging._def.unknownKeys,
          catchall: merging._def.catchall,
          shape: () => ({
            ...this._def.shape(),
            ...merging._def.shape()
          }),
          typeName: ZodFirstPartyTypeKind.ZodObject
        });
        return merged;
      }
      // merge<
      //   Incoming extends AnyZodObject,
      //   Augmentation extends Incoming["shape"],
      //   NewOutput extends {
      //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
      //       ? Augmentation[k]["_output"]
      //       : k extends keyof Output
      //       ? Output[k]
      //       : never;
      //   },
      //   NewInput extends {
      //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
      //       ? Augmentation[k]["_input"]
      //       : k extends keyof Input
      //       ? Input[k]
      //       : never;
      //   }
      // >(
      //   merging: Incoming
      // ): ZodObject<
      //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
      //   Incoming["_def"]["unknownKeys"],
      //   Incoming["_def"]["catchall"],
      //   NewOutput,
      //   NewInput
      // > {
      //   const merged: any = new ZodObject({
      //     unknownKeys: merging._def.unknownKeys,
      //     catchall: merging._def.catchall,
      //     shape: () =>
      //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
      //     typeName: ZodFirstPartyTypeKind.ZodObject,
      //   }) as any;
      //   return merged;
      // }
      setKey(key, schema) {
        return this.augment({ [key]: schema });
      }
      // merge<Incoming extends AnyZodObject>(
      //   merging: Incoming
      // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
      // ZodObject<
      //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
      //   Incoming["_def"]["unknownKeys"],
      //   Incoming["_def"]["catchall"]
      // > {
      //   // const mergedShape = objectUtil.mergeShapes(
      //   //   this._def.shape(),
      //   //   merging._def.shape()
      //   // );
      //   const merged: any = new ZodObject({
      //     unknownKeys: merging._def.unknownKeys,
      //     catchall: merging._def.catchall,
      //     shape: () =>
      //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
      //     typeName: ZodFirstPartyTypeKind.ZodObject,
      //   }) as any;
      //   return merged;
      // }
      catchall(index) {
        return new ZodObject({
          ...this._def,
          catchall: index
        });
      }
      pick(mask) {
        const shape = {};
        util.objectKeys(mask).forEach((key) => {
          if (mask[key] && this.shape[key]) {
            shape[key] = this.shape[key];
          }
        });
        return new ZodObject({
          ...this._def,
          shape: () => shape
        });
      }
      omit(mask) {
        const shape = {};
        util.objectKeys(this.shape).forEach((key) => {
          if (!mask[key]) {
            shape[key] = this.shape[key];
          }
        });
        return new ZodObject({
          ...this._def,
          shape: () => shape
        });
      }
      /**
       * @deprecated
       */
      deepPartial() {
        return deepPartialify(this);
      }
      partial(mask) {
        const newShape = {};
        util.objectKeys(this.shape).forEach((key) => {
          const fieldSchema = this.shape[key];
          if (mask && !mask[key]) {
            newShape[key] = fieldSchema;
          } else {
            newShape[key] = fieldSchema.optional();
          }
        });
        return new ZodObject({
          ...this._def,
          shape: () => newShape
        });
      }
      required(mask) {
        const newShape = {};
        util.objectKeys(this.shape).forEach((key) => {
          if (mask && !mask[key]) {
            newShape[key] = this.shape[key];
          } else {
            const fieldSchema = this.shape[key];
            let newField = fieldSchema;
            while (newField instanceof ZodOptional) {
              newField = newField._def.innerType;
            }
            newShape[key] = newField;
          }
        });
        return new ZodObject({
          ...this._def,
          shape: () => newShape
        });
      }
      keyof() {
        return createZodEnum(util.objectKeys(this.shape));
      }
    };
    __name(ZodObject, "ZodObject");
    ZodObject.create = (shape, params) => {
      return new ZodObject({
        shape: () => shape,
        unknownKeys: "strip",
        catchall: ZodNever.create(),
        typeName: ZodFirstPartyTypeKind.ZodObject,
        ...processCreateParams(params)
      });
    };
    ZodObject.strictCreate = (shape, params) => {
      return new ZodObject({
        shape: () => shape,
        unknownKeys: "strict",
        catchall: ZodNever.create(),
        typeName: ZodFirstPartyTypeKind.ZodObject,
        ...processCreateParams(params)
      });
    };
    ZodObject.lazycreate = (shape, params) => {
      return new ZodObject({
        shape,
        unknownKeys: "strip",
        catchall: ZodNever.create(),
        typeName: ZodFirstPartyTypeKind.ZodObject,
        ...processCreateParams(params)
      });
    };
    ZodUnion = class extends ZodType {
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        const options = this._def.options;
        function handleResults(results) {
          for (const result of results) {
            if (result.result.status === "valid") {
              return result.result;
            }
          }
          for (const result of results) {
            if (result.result.status === "dirty") {
              ctx.common.issues.push(...result.ctx.common.issues);
              return result.result;
            }
          }
          const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_union,
            unionErrors
          });
          return INVALID;
        }
        __name(handleResults, "handleResults");
        if (ctx.common.async) {
          return Promise.all(options.map(async (option) => {
            const childCtx = {
              ...ctx,
              common: {
                ...ctx.common,
                issues: []
              },
              parent: null
            };
            return {
              result: await option._parseAsync({
                data: ctx.data,
                path: ctx.path,
                parent: childCtx
              }),
              ctx: childCtx
            };
          })).then(handleResults);
        } else {
          let dirty = void 0;
          const issues = [];
          for (const option of options) {
            const childCtx = {
              ...ctx,
              common: {
                ...ctx.common,
                issues: []
              },
              parent: null
            };
            const result = option._parseSync({
              data: ctx.data,
              path: ctx.path,
              parent: childCtx
            });
            if (result.status === "valid") {
              return result;
            } else if (result.status === "dirty" && !dirty) {
              dirty = { result, ctx: childCtx };
            }
            if (childCtx.common.issues.length) {
              issues.push(childCtx.common.issues);
            }
          }
          if (dirty) {
            ctx.common.issues.push(...dirty.ctx.common.issues);
            return dirty.result;
          }
          const unionErrors = issues.map((issues2) => new ZodError(issues2));
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_union,
            unionErrors
          });
          return INVALID;
        }
      }
      get options() {
        return this._def.options;
      }
    };
    __name(ZodUnion, "ZodUnion");
    ZodUnion.create = (types, params) => {
      return new ZodUnion({
        options: types,
        typeName: ZodFirstPartyTypeKind.ZodUnion,
        ...processCreateParams(params)
      });
    };
    getDiscriminator = /* @__PURE__ */ __name((type) => {
      if (type instanceof ZodLazy) {
        return getDiscriminator(type.schema);
      } else if (type instanceof ZodEffects) {
        return getDiscriminator(type.innerType());
      } else if (type instanceof ZodLiteral) {
        return [type.value];
      } else if (type instanceof ZodEnum) {
        return type.options;
      } else if (type instanceof ZodNativeEnum) {
        return util.objectValues(type.enum);
      } else if (type instanceof ZodDefault) {
        return getDiscriminator(type._def.innerType);
      } else if (type instanceof ZodUndefined) {
        return [void 0];
      } else if (type instanceof ZodNull) {
        return [null];
      } else if (type instanceof ZodOptional) {
        return [void 0, ...getDiscriminator(type.unwrap())];
      } else if (type instanceof ZodNullable) {
        return [null, ...getDiscriminator(type.unwrap())];
      } else if (type instanceof ZodBranded) {
        return getDiscriminator(type.unwrap());
      } else if (type instanceof ZodReadonly) {
        return getDiscriminator(type.unwrap());
      } else if (type instanceof ZodCatch) {
        return getDiscriminator(type._def.innerType);
      } else {
        return [];
      }
    }, "getDiscriminator");
    ZodDiscriminatedUnion = class extends ZodType {
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.object) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.object,
            received: ctx.parsedType
          });
          return INVALID;
        }
        const discriminator = this.discriminator;
        const discriminatorValue = ctx.data[discriminator];
        const option = this.optionsMap.get(discriminatorValue);
        if (!option) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_union_discriminator,
            options: Array.from(this.optionsMap.keys()),
            path: [discriminator]
          });
          return INVALID;
        }
        if (ctx.common.async) {
          return option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
        } else {
          return option._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
        }
      }
      get discriminator() {
        return this._def.discriminator;
      }
      get options() {
        return this._def.options;
      }
      get optionsMap() {
        return this._def.optionsMap;
      }
      /**
       * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
       * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
       * have a different value for each object in the union.
       * @param discriminator the name of the discriminator property
       * @param types an array of object schemas
       * @param params
       */
      static create(discriminator, options, params) {
        const optionsMap = /* @__PURE__ */ new Map();
        for (const type of options) {
          const discriminatorValues = getDiscriminator(type.shape[discriminator]);
          if (!discriminatorValues.length) {
            throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
          }
          for (const value of discriminatorValues) {
            if (optionsMap.has(value)) {
              throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
            }
            optionsMap.set(value, type);
          }
        }
        return new ZodDiscriminatedUnion({
          typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
          discriminator,
          options,
          optionsMap,
          ...processCreateParams(params)
        });
      }
    };
    __name(ZodDiscriminatedUnion, "ZodDiscriminatedUnion");
    __name(mergeValues, "mergeValues");
    ZodIntersection = class extends ZodType {
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        const handleParsed = /* @__PURE__ */ __name((parsedLeft, parsedRight) => {
          if (isAborted(parsedLeft) || isAborted(parsedRight)) {
            return INVALID;
          }
          const merged = mergeValues(parsedLeft.value, parsedRight.value);
          if (!merged.valid) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.invalid_intersection_types
            });
            return INVALID;
          }
          if (isDirty(parsedLeft) || isDirty(parsedRight)) {
            status.dirty();
          }
          return { status: status.value, value: merged.data };
        }, "handleParsed");
        if (ctx.common.async) {
          return Promise.all([
            this._def.left._parseAsync({
              data: ctx.data,
              path: ctx.path,
              parent: ctx
            }),
            this._def.right._parseAsync({
              data: ctx.data,
              path: ctx.path,
              parent: ctx
            })
          ]).then(([left, right]) => handleParsed(left, right));
        } else {
          return handleParsed(this._def.left._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          }), this._def.right._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          }));
        }
      }
    };
    __name(ZodIntersection, "ZodIntersection");
    ZodIntersection.create = (left, right, params) => {
      return new ZodIntersection({
        left,
        right,
        typeName: ZodFirstPartyTypeKind.ZodIntersection,
        ...processCreateParams(params)
      });
    };
    ZodTuple = class extends ZodType {
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.array) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.array,
            received: ctx.parsedType
          });
          return INVALID;
        }
        if (ctx.data.length < this._def.items.length) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: this._def.items.length,
            inclusive: true,
            exact: false,
            type: "array"
          });
          return INVALID;
        }
        const rest = this._def.rest;
        if (!rest && ctx.data.length > this._def.items.length) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: this._def.items.length,
            inclusive: true,
            exact: false,
            type: "array"
          });
          status.dirty();
        }
        const items = [...ctx.data].map((item, itemIndex) => {
          const schema = this._def.items[itemIndex] || this._def.rest;
          if (!schema)
            return null;
          return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
        }).filter((x) => !!x);
        if (ctx.common.async) {
          return Promise.all(items).then((results) => {
            return ParseStatus.mergeArray(status, results);
          });
        } else {
          return ParseStatus.mergeArray(status, items);
        }
      }
      get items() {
        return this._def.items;
      }
      rest(rest) {
        return new ZodTuple({
          ...this._def,
          rest
        });
      }
    };
    __name(ZodTuple, "ZodTuple");
    ZodTuple.create = (schemas, params) => {
      if (!Array.isArray(schemas)) {
        throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
      }
      return new ZodTuple({
        items: schemas,
        typeName: ZodFirstPartyTypeKind.ZodTuple,
        rest: null,
        ...processCreateParams(params)
      });
    };
    ZodRecord = class extends ZodType {
      get keySchema() {
        return this._def.keyType;
      }
      get valueSchema() {
        return this._def.valueType;
      }
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.object) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.object,
            received: ctx.parsedType
          });
          return INVALID;
        }
        const pairs = [];
        const keyType = this._def.keyType;
        const valueType = this._def.valueType;
        for (const key in ctx.data) {
          pairs.push({
            key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
            value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
            alwaysSet: key in ctx.data
          });
        }
        if (ctx.common.async) {
          return ParseStatus.mergeObjectAsync(status, pairs);
        } else {
          return ParseStatus.mergeObjectSync(status, pairs);
        }
      }
      get element() {
        return this._def.valueType;
      }
      static create(first, second, third) {
        if (second instanceof ZodType) {
          return new ZodRecord({
            keyType: first,
            valueType: second,
            typeName: ZodFirstPartyTypeKind.ZodRecord,
            ...processCreateParams(third)
          });
        }
        return new ZodRecord({
          keyType: ZodString.create(),
          valueType: first,
          typeName: ZodFirstPartyTypeKind.ZodRecord,
          ...processCreateParams(second)
        });
      }
    };
    __name(ZodRecord, "ZodRecord");
    ZodMap = class extends ZodType {
      get keySchema() {
        return this._def.keyType;
      }
      get valueSchema() {
        return this._def.valueType;
      }
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.map) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.map,
            received: ctx.parsedType
          });
          return INVALID;
        }
        const keyType = this._def.keyType;
        const valueType = this._def.valueType;
        const pairs = [...ctx.data.entries()].map(([key, value], index) => {
          return {
            key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
            value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
          };
        });
        if (ctx.common.async) {
          const finalMap = /* @__PURE__ */ new Map();
          return Promise.resolve().then(async () => {
            for (const pair of pairs) {
              const key = await pair.key;
              const value = await pair.value;
              if (key.status === "aborted" || value.status === "aborted") {
                return INVALID;
              }
              if (key.status === "dirty" || value.status === "dirty") {
                status.dirty();
              }
              finalMap.set(key.value, value.value);
            }
            return { status: status.value, value: finalMap };
          });
        } else {
          const finalMap = /* @__PURE__ */ new Map();
          for (const pair of pairs) {
            const key = pair.key;
            const value = pair.value;
            if (key.status === "aborted" || value.status === "aborted") {
              return INVALID;
            }
            if (key.status === "dirty" || value.status === "dirty") {
              status.dirty();
            }
            finalMap.set(key.value, value.value);
          }
          return { status: status.value, value: finalMap };
        }
      }
    };
    __name(ZodMap, "ZodMap");
    ZodMap.create = (keyType, valueType, params) => {
      return new ZodMap({
        valueType,
        keyType,
        typeName: ZodFirstPartyTypeKind.ZodMap,
        ...processCreateParams(params)
      });
    };
    ZodSet = class extends ZodType {
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.set) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.set,
            received: ctx.parsedType
          });
          return INVALID;
        }
        const def = this._def;
        if (def.minSize !== null) {
          if (ctx.data.size < def.minSize.value) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: def.minSize.value,
              type: "set",
              inclusive: true,
              exact: false,
              message: def.minSize.message
            });
            status.dirty();
          }
        }
        if (def.maxSize !== null) {
          if (ctx.data.size > def.maxSize.value) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: def.maxSize.value,
              type: "set",
              inclusive: true,
              exact: false,
              message: def.maxSize.message
            });
            status.dirty();
          }
        }
        const valueType = this._def.valueType;
        function finalizeSet(elements2) {
          const parsedSet = /* @__PURE__ */ new Set();
          for (const element of elements2) {
            if (element.status === "aborted")
              return INVALID;
            if (element.status === "dirty")
              status.dirty();
            parsedSet.add(element.value);
          }
          return { status: status.value, value: parsedSet };
        }
        __name(finalizeSet, "finalizeSet");
        const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
        if (ctx.common.async) {
          return Promise.all(elements).then((elements2) => finalizeSet(elements2));
        } else {
          return finalizeSet(elements);
        }
      }
      min(minSize, message) {
        return new ZodSet({
          ...this._def,
          minSize: { value: minSize, message: errorUtil.toString(message) }
        });
      }
      max(maxSize, message) {
        return new ZodSet({
          ...this._def,
          maxSize: { value: maxSize, message: errorUtil.toString(message) }
        });
      }
      size(size, message) {
        return this.min(size, message).max(size, message);
      }
      nonempty(message) {
        return this.min(1, message);
      }
    };
    __name(ZodSet, "ZodSet");
    ZodSet.create = (valueType, params) => {
      return new ZodSet({
        valueType,
        minSize: null,
        maxSize: null,
        typeName: ZodFirstPartyTypeKind.ZodSet,
        ...processCreateParams(params)
      });
    };
    ZodFunction = class extends ZodType {
      constructor() {
        super(...arguments);
        this.validate = this.implement;
      }
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.function) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.function,
            received: ctx.parsedType
          });
          return INVALID;
        }
        function makeArgsIssue(args, error) {
          return makeIssue({
            data: args,
            path: ctx.path,
            errorMaps: [
              ctx.common.contextualErrorMap,
              ctx.schemaErrorMap,
              getErrorMap(),
              errorMap
            ].filter((x) => !!x),
            issueData: {
              code: ZodIssueCode.invalid_arguments,
              argumentsError: error
            }
          });
        }
        __name(makeArgsIssue, "makeArgsIssue");
        function makeReturnsIssue(returns, error) {
          return makeIssue({
            data: returns,
            path: ctx.path,
            errorMaps: [
              ctx.common.contextualErrorMap,
              ctx.schemaErrorMap,
              getErrorMap(),
              errorMap
            ].filter((x) => !!x),
            issueData: {
              code: ZodIssueCode.invalid_return_type,
              returnTypeError: error
            }
          });
        }
        __name(makeReturnsIssue, "makeReturnsIssue");
        const params = { errorMap: ctx.common.contextualErrorMap };
        const fn = ctx.data;
        if (this._def.returns instanceof ZodPromise) {
          const me = this;
          return OK(async function(...args) {
            const error = new ZodError([]);
            const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
              error.addIssue(makeArgsIssue(args, e));
              throw error;
            });
            const result = await Reflect.apply(fn, this, parsedArgs);
            const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
              error.addIssue(makeReturnsIssue(result, e));
              throw error;
            });
            return parsedReturns;
          });
        } else {
          const me = this;
          return OK(function(...args) {
            const parsedArgs = me._def.args.safeParse(args, params);
            if (!parsedArgs.success) {
              throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
            }
            const result = Reflect.apply(fn, this, parsedArgs.data);
            const parsedReturns = me._def.returns.safeParse(result, params);
            if (!parsedReturns.success) {
              throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
            }
            return parsedReturns.data;
          });
        }
      }
      parameters() {
        return this._def.args;
      }
      returnType() {
        return this._def.returns;
      }
      args(...items) {
        return new ZodFunction({
          ...this._def,
          args: ZodTuple.create(items).rest(ZodUnknown.create())
        });
      }
      returns(returnType) {
        return new ZodFunction({
          ...this._def,
          returns: returnType
        });
      }
      implement(func) {
        const validatedFunc = this.parse(func);
        return validatedFunc;
      }
      strictImplement(func) {
        const validatedFunc = this.parse(func);
        return validatedFunc;
      }
      static create(args, returns, params) {
        return new ZodFunction({
          args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
          returns: returns || ZodUnknown.create(),
          typeName: ZodFirstPartyTypeKind.ZodFunction,
          ...processCreateParams(params)
        });
      }
    };
    __name(ZodFunction, "ZodFunction");
    ZodLazy = class extends ZodType {
      get schema() {
        return this._def.getter();
      }
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        const lazySchema = this._def.getter();
        return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
      }
    };
    __name(ZodLazy, "ZodLazy");
    ZodLazy.create = (getter, params) => {
      return new ZodLazy({
        getter,
        typeName: ZodFirstPartyTypeKind.ZodLazy,
        ...processCreateParams(params)
      });
    };
    ZodLiteral = class extends ZodType {
      _parse(input) {
        if (input.data !== this._def.value) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            received: ctx.data,
            code: ZodIssueCode.invalid_literal,
            expected: this._def.value
          });
          return INVALID;
        }
        return { status: "valid", value: input.data };
      }
      get value() {
        return this._def.value;
      }
    };
    __name(ZodLiteral, "ZodLiteral");
    ZodLiteral.create = (value, params) => {
      return new ZodLiteral({
        value,
        typeName: ZodFirstPartyTypeKind.ZodLiteral,
        ...processCreateParams(params)
      });
    };
    __name(createZodEnum, "createZodEnum");
    ZodEnum = class extends ZodType {
      constructor() {
        super(...arguments);
        _ZodEnum_cache.set(this, void 0);
      }
      _parse(input) {
        if (typeof input.data !== "string") {
          const ctx = this._getOrReturnCtx(input);
          const expectedValues = this._def.values;
          addIssueToContext(ctx, {
            expected: util.joinValues(expectedValues),
            received: ctx.parsedType,
            code: ZodIssueCode.invalid_type
          });
          return INVALID;
        }
        if (!__classPrivateFieldGet(this, _ZodEnum_cache, "f")) {
          __classPrivateFieldSet(this, _ZodEnum_cache, new Set(this._def.values), "f");
        }
        if (!__classPrivateFieldGet(this, _ZodEnum_cache, "f").has(input.data)) {
          const ctx = this._getOrReturnCtx(input);
          const expectedValues = this._def.values;
          addIssueToContext(ctx, {
            received: ctx.data,
            code: ZodIssueCode.invalid_enum_value,
            options: expectedValues
          });
          return INVALID;
        }
        return OK(input.data);
      }
      get options() {
        return this._def.values;
      }
      get enum() {
        const enumValues = {};
        for (const val of this._def.values) {
          enumValues[val] = val;
        }
        return enumValues;
      }
      get Values() {
        const enumValues = {};
        for (const val of this._def.values) {
          enumValues[val] = val;
        }
        return enumValues;
      }
      get Enum() {
        const enumValues = {};
        for (const val of this._def.values) {
          enumValues[val] = val;
        }
        return enumValues;
      }
      extract(values, newDef = this._def) {
        return ZodEnum.create(values, {
          ...this._def,
          ...newDef
        });
      }
      exclude(values, newDef = this._def) {
        return ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
          ...this._def,
          ...newDef
        });
      }
    };
    __name(ZodEnum, "ZodEnum");
    _ZodEnum_cache = /* @__PURE__ */ new WeakMap();
    ZodEnum.create = createZodEnum;
    ZodNativeEnum = class extends ZodType {
      constructor() {
        super(...arguments);
        _ZodNativeEnum_cache.set(this, void 0);
      }
      _parse(input) {
        const nativeEnumValues = util.getValidEnumValues(this._def.values);
        const ctx = this._getOrReturnCtx(input);
        if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
          const expectedValues = util.objectValues(nativeEnumValues);
          addIssueToContext(ctx, {
            expected: util.joinValues(expectedValues),
            received: ctx.parsedType,
            code: ZodIssueCode.invalid_type
          });
          return INVALID;
        }
        if (!__classPrivateFieldGet(this, _ZodNativeEnum_cache, "f")) {
          __classPrivateFieldSet(this, _ZodNativeEnum_cache, new Set(util.getValidEnumValues(this._def.values)), "f");
        }
        if (!__classPrivateFieldGet(this, _ZodNativeEnum_cache, "f").has(input.data)) {
          const expectedValues = util.objectValues(nativeEnumValues);
          addIssueToContext(ctx, {
            received: ctx.data,
            code: ZodIssueCode.invalid_enum_value,
            options: expectedValues
          });
          return INVALID;
        }
        return OK(input.data);
      }
      get enum() {
        return this._def.values;
      }
    };
    __name(ZodNativeEnum, "ZodNativeEnum");
    _ZodNativeEnum_cache = /* @__PURE__ */ new WeakMap();
    ZodNativeEnum.create = (values, params) => {
      return new ZodNativeEnum({
        values,
        typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
        ...processCreateParams(params)
      });
    };
    ZodPromise = class extends ZodType {
      unwrap() {
        return this._def.type;
      }
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.promise,
            received: ctx.parsedType
          });
          return INVALID;
        }
        const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
        return OK(promisified.then((data) => {
          return this._def.type.parseAsync(data, {
            path: ctx.path,
            errorMap: ctx.common.contextualErrorMap
          });
        }));
      }
    };
    __name(ZodPromise, "ZodPromise");
    ZodPromise.create = (schema, params) => {
      return new ZodPromise({
        type: schema,
        typeName: ZodFirstPartyTypeKind.ZodPromise,
        ...processCreateParams(params)
      });
    };
    ZodEffects = class extends ZodType {
      innerType() {
        return this._def.schema;
      }
      sourceType() {
        return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
      }
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        const effect = this._def.effect || null;
        const checkCtx = {
          addIssue: (arg) => {
            addIssueToContext(ctx, arg);
            if (arg.fatal) {
              status.abort();
            } else {
              status.dirty();
            }
          },
          get path() {
            return ctx.path;
          }
        };
        checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
        if (effect.type === "preprocess") {
          const processed = effect.transform(ctx.data, checkCtx);
          if (ctx.common.async) {
            return Promise.resolve(processed).then(async (processed2) => {
              if (status.value === "aborted")
                return INVALID;
              const result = await this._def.schema._parseAsync({
                data: processed2,
                path: ctx.path,
                parent: ctx
              });
              if (result.status === "aborted")
                return INVALID;
              if (result.status === "dirty")
                return DIRTY(result.value);
              if (status.value === "dirty")
                return DIRTY(result.value);
              return result;
            });
          } else {
            if (status.value === "aborted")
              return INVALID;
            const result = this._def.schema._parseSync({
              data: processed,
              path: ctx.path,
              parent: ctx
            });
            if (result.status === "aborted")
              return INVALID;
            if (result.status === "dirty")
              return DIRTY(result.value);
            if (status.value === "dirty")
              return DIRTY(result.value);
            return result;
          }
        }
        if (effect.type === "refinement") {
          const executeRefinement = /* @__PURE__ */ __name((acc) => {
            const result = effect.refinement(acc, checkCtx);
            if (ctx.common.async) {
              return Promise.resolve(result);
            }
            if (result instanceof Promise) {
              throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
            }
            return acc;
          }, "executeRefinement");
          if (ctx.common.async === false) {
            const inner = this._def.schema._parseSync({
              data: ctx.data,
              path: ctx.path,
              parent: ctx
            });
            if (inner.status === "aborted")
              return INVALID;
            if (inner.status === "dirty")
              status.dirty();
            executeRefinement(inner.value);
            return { status: status.value, value: inner.value };
          } else {
            return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
              if (inner.status === "aborted")
                return INVALID;
              if (inner.status === "dirty")
                status.dirty();
              return executeRefinement(inner.value).then(() => {
                return { status: status.value, value: inner.value };
              });
            });
          }
        }
        if (effect.type === "transform") {
          if (ctx.common.async === false) {
            const base = this._def.schema._parseSync({
              data: ctx.data,
              path: ctx.path,
              parent: ctx
            });
            if (!isValid(base))
              return base;
            const result = effect.transform(base.value, checkCtx);
            if (result instanceof Promise) {
              throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
            }
            return { status: status.value, value: result };
          } else {
            return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
              if (!isValid(base))
                return base;
              return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({ status: status.value, value: result }));
            });
          }
        }
        util.assertNever(effect);
      }
    };
    __name(ZodEffects, "ZodEffects");
    ZodEffects.create = (schema, effect, params) => {
      return new ZodEffects({
        schema,
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        effect,
        ...processCreateParams(params)
      });
    };
    ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
      return new ZodEffects({
        schema,
        effect: { type: "preprocess", transform: preprocess },
        typeName: ZodFirstPartyTypeKind.ZodEffects,
        ...processCreateParams(params)
      });
    };
    ZodOptional = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType === ZodParsedType.undefined) {
          return OK(void 0);
        }
        return this._def.innerType._parse(input);
      }
      unwrap() {
        return this._def.innerType;
      }
    };
    __name(ZodOptional, "ZodOptional");
    ZodOptional.create = (type, params) => {
      return new ZodOptional({
        innerType: type,
        typeName: ZodFirstPartyTypeKind.ZodOptional,
        ...processCreateParams(params)
      });
    };
    ZodNullable = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType === ZodParsedType.null) {
          return OK(null);
        }
        return this._def.innerType._parse(input);
      }
      unwrap() {
        return this._def.innerType;
      }
    };
    __name(ZodNullable, "ZodNullable");
    ZodNullable.create = (type, params) => {
      return new ZodNullable({
        innerType: type,
        typeName: ZodFirstPartyTypeKind.ZodNullable,
        ...processCreateParams(params)
      });
    };
    ZodDefault = class extends ZodType {
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        let data = ctx.data;
        if (ctx.parsedType === ZodParsedType.undefined) {
          data = this._def.defaultValue();
        }
        return this._def.innerType._parse({
          data,
          path: ctx.path,
          parent: ctx
        });
      }
      removeDefault() {
        return this._def.innerType;
      }
    };
    __name(ZodDefault, "ZodDefault");
    ZodDefault.create = (type, params) => {
      return new ZodDefault({
        innerType: type,
        typeName: ZodFirstPartyTypeKind.ZodDefault,
        defaultValue: typeof params.default === "function" ? params.default : () => params.default,
        ...processCreateParams(params)
      });
    };
    ZodCatch = class extends ZodType {
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        const newCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          }
        };
        const result = this._def.innerType._parse({
          data: newCtx.data,
          path: newCtx.path,
          parent: {
            ...newCtx
          }
        });
        if (isAsync(result)) {
          return result.then((result2) => {
            return {
              status: "valid",
              value: result2.status === "valid" ? result2.value : this._def.catchValue({
                get error() {
                  return new ZodError(newCtx.common.issues);
                },
                input: newCtx.data
              })
            };
          });
        } else {
          return {
            status: "valid",
            value: result.status === "valid" ? result.value : this._def.catchValue({
              get error() {
                return new ZodError(newCtx.common.issues);
              },
              input: newCtx.data
            })
          };
        }
      }
      removeCatch() {
        return this._def.innerType;
      }
    };
    __name(ZodCatch, "ZodCatch");
    ZodCatch.create = (type, params) => {
      return new ZodCatch({
        innerType: type,
        typeName: ZodFirstPartyTypeKind.ZodCatch,
        catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
        ...processCreateParams(params)
      });
    };
    ZodNaN = class extends ZodType {
      _parse(input) {
        const parsedType = this._getType(input);
        if (parsedType !== ZodParsedType.nan) {
          const ctx = this._getOrReturnCtx(input);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: ZodParsedType.nan,
            received: ctx.parsedType
          });
          return INVALID;
        }
        return { status: "valid", value: input.data };
      }
    };
    __name(ZodNaN, "ZodNaN");
    ZodNaN.create = (params) => {
      return new ZodNaN({
        typeName: ZodFirstPartyTypeKind.ZodNaN,
        ...processCreateParams(params)
      });
    };
    BRAND = Symbol("zod_brand");
    ZodBranded = class extends ZodType {
      _parse(input) {
        const { ctx } = this._processInputParams(input);
        const data = ctx.data;
        return this._def.type._parse({
          data,
          path: ctx.path,
          parent: ctx
        });
      }
      unwrap() {
        return this._def.type;
      }
    };
    __name(ZodBranded, "ZodBranded");
    ZodPipeline = class extends ZodType {
      _parse(input) {
        const { status, ctx } = this._processInputParams(input);
        if (ctx.common.async) {
          const handleAsync = /* @__PURE__ */ __name(async () => {
            const inResult = await this._def.in._parseAsync({
              data: ctx.data,
              path: ctx.path,
              parent: ctx
            });
            if (inResult.status === "aborted")
              return INVALID;
            if (inResult.status === "dirty") {
              status.dirty();
              return DIRTY(inResult.value);
            } else {
              return this._def.out._parseAsync({
                data: inResult.value,
                path: ctx.path,
                parent: ctx
              });
            }
          }, "handleAsync");
          return handleAsync();
        } else {
          const inResult = this._def.in._parseSync({
            data: ctx.data,
            path: ctx.path,
            parent: ctx
          });
          if (inResult.status === "aborted")
            return INVALID;
          if (inResult.status === "dirty") {
            status.dirty();
            return {
              status: "dirty",
              value: inResult.value
            };
          } else {
            return this._def.out._parseSync({
              data: inResult.value,
              path: ctx.path,
              parent: ctx
            });
          }
        }
      }
      static create(a, b) {
        return new ZodPipeline({
          in: a,
          out: b,
          typeName: ZodFirstPartyTypeKind.ZodPipeline
        });
      }
    };
    __name(ZodPipeline, "ZodPipeline");
    ZodReadonly = class extends ZodType {
      _parse(input) {
        const result = this._def.innerType._parse(input);
        const freeze = /* @__PURE__ */ __name((data) => {
          if (isValid(data)) {
            data.value = Object.freeze(data.value);
          }
          return data;
        }, "freeze");
        return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
      }
      unwrap() {
        return this._def.innerType;
      }
    };
    __name(ZodReadonly, "ZodReadonly");
    ZodReadonly.create = (type, params) => {
      return new ZodReadonly({
        innerType: type,
        typeName: ZodFirstPartyTypeKind.ZodReadonly,
        ...processCreateParams(params)
      });
    };
    __name(custom, "custom");
    late = {
      object: ZodObject.lazycreate
    };
    (function(ZodFirstPartyTypeKind2) {
      ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
      ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
      ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
      ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
      ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
      ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
      ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
      ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
      ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
      ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
      ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
      ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
      ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
      ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
      ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
      ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
      ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
      ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
      ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
      ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
      ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
      ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
      ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
      ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
      ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
      ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
      ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
      ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
      ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
      ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
      ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
      ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
      ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
      ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
      ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
      ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
    })(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
    instanceOfType = /* @__PURE__ */ __name((cls, params = {
      message: `Input not instance of ${cls.name}`
    }) => custom((data) => data instanceof cls, params), "instanceOfType");
    stringType = ZodString.create;
    numberType = ZodNumber.create;
    nanType = ZodNaN.create;
    bigIntType = ZodBigInt.create;
    booleanType = ZodBoolean.create;
    dateType = ZodDate.create;
    symbolType = ZodSymbol.create;
    undefinedType = ZodUndefined.create;
    nullType = ZodNull.create;
    anyType = ZodAny.create;
    unknownType = ZodUnknown.create;
    neverType = ZodNever.create;
    voidType = ZodVoid.create;
    arrayType = ZodArray.create;
    objectType = ZodObject.create;
    strictObjectType = ZodObject.strictCreate;
    unionType = ZodUnion.create;
    discriminatedUnionType = ZodDiscriminatedUnion.create;
    intersectionType = ZodIntersection.create;
    tupleType = ZodTuple.create;
    recordType = ZodRecord.create;
    mapType = ZodMap.create;
    setType = ZodSet.create;
    functionType = ZodFunction.create;
    lazyType = ZodLazy.create;
    literalType = ZodLiteral.create;
    enumType = ZodEnum.create;
    nativeEnumType = ZodNativeEnum.create;
    promiseType = ZodPromise.create;
    effectsType = ZodEffects.create;
    optionalType = ZodOptional.create;
    nullableType = ZodNullable.create;
    preprocessType = ZodEffects.createWithPreprocess;
    pipelineType = ZodPipeline.create;
    ostring = /* @__PURE__ */ __name(() => stringType().optional(), "ostring");
    onumber = /* @__PURE__ */ __name(() => numberType().optional(), "onumber");
    oboolean = /* @__PURE__ */ __name(() => booleanType().optional(), "oboolean");
    coerce = {
      string: (arg) => ZodString.create({ ...arg, coerce: true }),
      number: (arg) => ZodNumber.create({ ...arg, coerce: true }),
      boolean: (arg) => ZodBoolean.create({
        ...arg,
        coerce: true
      }),
      bigint: (arg) => ZodBigInt.create({ ...arg, coerce: true }),
      date: (arg) => ZodDate.create({ ...arg, coerce: true })
    };
    NEVER = INVALID;
    z = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      defaultErrorMap: errorMap,
      setErrorMap,
      getErrorMap,
      makeIssue,
      EMPTY_PATH,
      addIssueToContext,
      ParseStatus,
      INVALID,
      DIRTY,
      OK,
      isAborted,
      isDirty,
      isValid,
      isAsync,
      get util() {
        return util;
      },
      get objectUtil() {
        return objectUtil;
      },
      ZodParsedType,
      getParsedType,
      ZodType,
      datetimeRegex,
      ZodString,
      ZodNumber,
      ZodBigInt,
      ZodBoolean,
      ZodDate,
      ZodSymbol,
      ZodUndefined,
      ZodNull,
      ZodAny,
      ZodUnknown,
      ZodNever,
      ZodVoid,
      ZodArray,
      ZodObject,
      ZodUnion,
      ZodDiscriminatedUnion,
      ZodIntersection,
      ZodTuple,
      ZodRecord,
      ZodMap,
      ZodSet,
      ZodFunction,
      ZodLazy,
      ZodLiteral,
      ZodEnum,
      ZodNativeEnum,
      ZodPromise,
      ZodEffects,
      ZodTransformer: ZodEffects,
      ZodOptional,
      ZodNullable,
      ZodDefault,
      ZodCatch,
      ZodNaN,
      BRAND,
      ZodBranded,
      ZodPipeline,
      ZodReadonly,
      custom,
      Schema: ZodType,
      ZodSchema: ZodType,
      late,
      get ZodFirstPartyTypeKind() {
        return ZodFirstPartyTypeKind;
      },
      coerce,
      any: anyType,
      array: arrayType,
      bigint: bigIntType,
      boolean: booleanType,
      date: dateType,
      discriminatedUnion: discriminatedUnionType,
      effect: effectsType,
      "enum": enumType,
      "function": functionType,
      "instanceof": instanceOfType,
      intersection: intersectionType,
      lazy: lazyType,
      literal: literalType,
      map: mapType,
      nan: nanType,
      nativeEnum: nativeEnumType,
      never: neverType,
      "null": nullType,
      nullable: nullableType,
      number: numberType,
      object: objectType,
      oboolean,
      onumber,
      optional: optionalType,
      ostring,
      pipeline: pipelineType,
      preprocess: preprocessType,
      promise: promiseType,
      record: recordType,
      set: setType,
      strictObject: strictObjectType,
      string: stringType,
      symbol: symbolType,
      transformer: effectsType,
      tuple: tupleType,
      "undefined": undefinedType,
      union: unionType,
      unknown: unknownType,
      "void": voidType,
      NEVER,
      ZodIssueCode,
      quotelessJson,
      ZodError
    });
  }
});

// ../src/services/alplakes.ts
var ALPLAKES_BASE, pad, alplakesTime, VarSchema, NumOrObj, LakePointSchema;
var init_alplakes = __esm({
  "../src/services/alplakes.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_lib();
    ALPLAKES_BASE = "https://alplakes-api.eawag.ch";
    pad = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "pad");
    alplakesTime = /* @__PURE__ */ __name((ms) => {
      const d = new Date(ms);
      return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}00`;
    }, "alplakesTime");
    VarSchema = z.object({ data: z.array(z.number().nullable()), unit: z.string().optional() }).passthrough();
    NumOrObj = z.union([z.number(), z.object({ data: z.number() }).passthrough()]).transform((v) => typeof v === "number" ? v : v.data);
    LakePointSchema = z.object({
      time: z.array(z.string()),
      lat: z.number().optional(),
      // absent for Simstrat 1D (lake-wide)
      lng: z.number().optional(),
      // Alplakes returned plain numbers until Nov 2026, now { data, unit, description } objects — accept both.
      depth: NumOrObj,
      distance: NumOrObj.optional(),
      variables: z.object({ temperature: VarSchema.optional(), T: VarSchema.optional() }).passthrough()
      // 3D: temperature, Simstrat 1D: T
    });
  }
});

// ../src/config/location.ts
var LAKE_MODEL_POINT, TIMEZONE;
var init_location = __esm({
  "../src/config/location.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    LAKE_MODEL_POINT = {
      id: "alplakes-au",
      nameTr: "G\xF6l modeli noktas\u0131 (Au a\xE7\u0131\u011F\u0131)",
      lat: 47.249,
      lng: 8.646,
      verified: true,
      note: "Alplakes Delft3D-Flow modelinin en yak\u0131n h\xFCcresi. \xD6l\xE7\xFCm de\u011Fil, model tahmini."
    };
    TIMEZONE = "Europe/Zurich";
  }
});

// ../node_modules/@netlify/blobs/dist/chunk-GUEW34CP.js
var NF_ERROR, NF_REQUEST_ID, BlobsInternalError, collectIterator, base64Decode, base64Encode, getEnvironment, getEnvironmentContext, setEnvironmentContext, MissingBlobsEnvironmentError, BASE64_PREFIX, METADATA_HEADER_INTERNAL, METADATA_HEADER_EXTERNAL, METADATA_MAX_SIZE, encodeMetadata, decodeMetadata, getMetadataFromResponse, BlobsConsistencyError, REGION_AUTO, regions, isValidRegion, InvalidBlobsRegionError, DEFAULT_RETRY_DELAY, MIN_RETRY_DELAY, MAX_RETRY, RATE_LIMIT_HEADER, fetchAndRetry, getDelay, sleep, SIGNED_URL_ACCEPT_HEADER, Client, getClientOptions;
var init_chunk_GUEW34CP = __esm({
  "../node_modules/@netlify/blobs/dist/chunk-GUEW34CP.js"() {
    init_functionsRoutes_0_11906810989803773();
    NF_ERROR = "x-nf-error";
    NF_REQUEST_ID = "x-nf-request-id";
    BlobsInternalError = /* @__PURE__ */ __name(class extends Error {
      constructor(res) {
        let details = res.headers.get(NF_ERROR) || `${res.status} status code`;
        if (res.headers.has(NF_REQUEST_ID)) {
          details += `, ID: ${res.headers.get(NF_REQUEST_ID)}`;
        }
        super(`Netlify Blobs has generated an internal error (${details})`);
        this.name = "BlobsInternalError";
      }
    }, "BlobsInternalError");
    collectIterator = /* @__PURE__ */ __name(async (iterator) => {
      const result = [];
      for await (const item of iterator) {
        result.push(item);
      }
      return result;
    }, "collectIterator");
    base64Decode = /* @__PURE__ */ __name((input) => {
      const { Buffer: Buffer2 } = globalThis;
      if (Buffer2) {
        return Buffer2.from(input, "base64").toString();
      }
      return atob(input);
    }, "base64Decode");
    base64Encode = /* @__PURE__ */ __name((input) => {
      const { Buffer: Buffer2 } = globalThis;
      if (Buffer2) {
        return Buffer2.from(input).toString("base64");
      }
      return btoa(input);
    }, "base64Encode");
    getEnvironment = /* @__PURE__ */ __name(() => {
      const { Deno, Netlify, process } = globalThis;
      return Netlify?.env ?? Deno?.env ?? {
        delete: (key) => delete process?.env[key],
        get: (key) => process?.env[key],
        has: (key) => Boolean(process?.env[key]),
        set: (key, value) => {
          if (process?.env) {
            process.env[key] = value;
          }
        },
        toObject: () => process?.env ?? {}
      };
    }, "getEnvironment");
    getEnvironmentContext = /* @__PURE__ */ __name(() => {
      const context = globalThis.netlifyBlobsContext || getEnvironment().get("NETLIFY_BLOBS_CONTEXT");
      if (typeof context !== "string" || !context) {
        return {};
      }
      const data = base64Decode(context);
      try {
        return JSON.parse(data);
      } catch {
      }
      return {};
    }, "getEnvironmentContext");
    setEnvironmentContext = /* @__PURE__ */ __name((context) => {
      const encodedContext = base64Encode(JSON.stringify(context));
      getEnvironment().set("NETLIFY_BLOBS_CONTEXT", encodedContext);
    }, "setEnvironmentContext");
    MissingBlobsEnvironmentError = /* @__PURE__ */ __name(class extends Error {
      constructor(requiredProperties) {
        super(
          `The environment has not been configured to use Netlify Blobs. To use it manually, supply the following properties when creating a store: ${requiredProperties.join(
            ", "
          )}`
        );
        this.name = "MissingBlobsEnvironmentError";
      }
    }, "MissingBlobsEnvironmentError");
    BASE64_PREFIX = "b64;";
    METADATA_HEADER_INTERNAL = "x-amz-meta-user";
    METADATA_HEADER_EXTERNAL = "netlify-blobs-metadata";
    METADATA_MAX_SIZE = 2 * 1024;
    encodeMetadata = /* @__PURE__ */ __name((metadata) => {
      if (!metadata) {
        return null;
      }
      const encodedObject = base64Encode(JSON.stringify(metadata));
      const payload = `b64;${encodedObject}`;
      if (METADATA_HEADER_EXTERNAL.length + payload.length > METADATA_MAX_SIZE) {
        throw new Error("Metadata object exceeds the maximum size");
      }
      return payload;
    }, "encodeMetadata");
    decodeMetadata = /* @__PURE__ */ __name((header) => {
      if (!header || !header.startsWith(BASE64_PREFIX)) {
        return {};
      }
      const encodedData = header.slice(BASE64_PREFIX.length);
      const decodedData = base64Decode(encodedData);
      const metadata = JSON.parse(decodedData);
      return metadata;
    }, "decodeMetadata");
    getMetadataFromResponse = /* @__PURE__ */ __name((response) => {
      if (!response.headers) {
        return {};
      }
      const value = response.headers.get(METADATA_HEADER_EXTERNAL) || response.headers.get(METADATA_HEADER_INTERNAL);
      try {
        return decodeMetadata(value);
      } catch {
        throw new Error(
          "An internal error occurred while trying to retrieve the metadata for an entry. Please try updating to the latest version of the Netlify Blobs client."
        );
      }
    }, "getMetadataFromResponse");
    BlobsConsistencyError = /* @__PURE__ */ __name(class extends Error {
      constructor() {
        super(
          `Netlify Blobs has failed to perform a read using strong consistency because the environment has not been configured with a 'uncachedEdgeURL' property`
        );
        this.name = "BlobsConsistencyError";
      }
    }, "BlobsConsistencyError");
    REGION_AUTO = "auto";
    regions = {
      "us-east-1": true,
      "us-east-2": true
    };
    isValidRegion = /* @__PURE__ */ __name((input) => Object.keys(regions).includes(input), "isValidRegion");
    InvalidBlobsRegionError = /* @__PURE__ */ __name(class extends Error {
      constructor(region) {
        super(
          `${region} is not a supported Netlify Blobs region. Supported values are: ${Object.keys(regions).join(", ")}.`
        );
        this.name = "InvalidBlobsRegionError";
      }
    }, "InvalidBlobsRegionError");
    DEFAULT_RETRY_DELAY = getEnvironment().get("NODE_ENV") === "test" ? 1 : 5e3;
    MIN_RETRY_DELAY = 1e3;
    MAX_RETRY = 5;
    RATE_LIMIT_HEADER = "X-RateLimit-Reset";
    fetchAndRetry = /* @__PURE__ */ __name(async (fetch2, url, options, attemptsLeft = MAX_RETRY) => {
      try {
        const res = await fetch2(url, options);
        if (attemptsLeft > 0 && (res.status === 429 || res.status >= 500)) {
          const delay = getDelay(res.headers.get(RATE_LIMIT_HEADER));
          await sleep(delay);
          return fetchAndRetry(fetch2, url, options, attemptsLeft - 1);
        }
        return res;
      } catch (error) {
        if (attemptsLeft === 0) {
          throw error;
        }
        const delay = getDelay();
        await sleep(delay);
        return fetchAndRetry(fetch2, url, options, attemptsLeft - 1);
      }
    }, "fetchAndRetry");
    getDelay = /* @__PURE__ */ __name((rateLimitReset) => {
      if (!rateLimitReset) {
        return DEFAULT_RETRY_DELAY;
      }
      return Math.max(Number(rateLimitReset) * 1e3 - Date.now(), MIN_RETRY_DELAY);
    }, "getDelay");
    sleep = /* @__PURE__ */ __name((ms) => new Promise((resolve) => {
      setTimeout(resolve, ms);
    }), "sleep");
    SIGNED_URL_ACCEPT_HEADER = "application/json;type=signed-url";
    Client = /* @__PURE__ */ __name(class {
      constructor({ apiURL, consistency, edgeURL, fetch: fetch2, region, siteID, token, uncachedEdgeURL }) {
        this.apiURL = apiURL;
        this.consistency = consistency ?? "eventual";
        this.edgeURL = edgeURL;
        this.fetch = fetch2 ?? globalThis.fetch;
        this.region = region;
        this.siteID = siteID;
        this.token = token;
        this.uncachedEdgeURL = uncachedEdgeURL;
        if (!this.fetch) {
          throw new Error(
            "Netlify Blobs could not find a `fetch` client in the global scope. You can either update your runtime to a version that includes `fetch` (like Node.js 18.0.0 or above), or you can supply your own implementation using the `fetch` property."
          );
        }
      }
      async getFinalRequest({
        consistency: opConsistency,
        key,
        metadata,
        method,
        parameters = {},
        storeName
      }) {
        const encodedMetadata = encodeMetadata(metadata);
        const consistency = opConsistency ?? this.consistency;
        let urlPath = `/${this.siteID}`;
        if (storeName) {
          urlPath += `/${storeName}`;
        }
        if (key) {
          urlPath += `/${key}`;
        }
        if (this.edgeURL) {
          if (consistency === "strong" && !this.uncachedEdgeURL) {
            throw new BlobsConsistencyError();
          }
          const headers = {
            authorization: `Bearer ${this.token}`
          };
          if (encodedMetadata) {
            headers[METADATA_HEADER_INTERNAL] = encodedMetadata;
          }
          if (this.region) {
            urlPath = `/region:${this.region}${urlPath}`;
          }
          const url2 = new URL(urlPath, consistency === "strong" ? this.uncachedEdgeURL : this.edgeURL);
          for (const key2 in parameters) {
            url2.searchParams.set(key2, parameters[key2]);
          }
          return {
            headers,
            url: url2.toString()
          };
        }
        const apiHeaders = { authorization: `Bearer ${this.token}` };
        const url = new URL(`/api/v1/blobs${urlPath}`, this.apiURL ?? "https://api.netlify.com");
        for (const key2 in parameters) {
          url.searchParams.set(key2, parameters[key2]);
        }
        if (this.region) {
          url.searchParams.set("region", this.region);
        }
        if (storeName === void 0 || key === void 0) {
          return {
            headers: apiHeaders,
            url: url.toString()
          };
        }
        if (encodedMetadata) {
          apiHeaders[METADATA_HEADER_EXTERNAL] = encodedMetadata;
        }
        if (method === "head" || method === "delete") {
          return {
            headers: apiHeaders,
            url: url.toString()
          };
        }
        const res = await this.fetch(url.toString(), {
          headers: { ...apiHeaders, accept: SIGNED_URL_ACCEPT_HEADER },
          method
        });
        if (res.status !== 200) {
          throw new BlobsInternalError(res);
        }
        const { url: signedURL } = await res.json();
        const userHeaders = encodedMetadata ? { [METADATA_HEADER_INTERNAL]: encodedMetadata } : void 0;
        return {
          headers: userHeaders,
          url: signedURL
        };
      }
      async makeRequest({
        body,
        consistency,
        headers: extraHeaders,
        key,
        metadata,
        method,
        parameters,
        storeName
      }) {
        const { headers: baseHeaders = {}, url } = await this.getFinalRequest({
          consistency,
          key,
          metadata,
          method,
          parameters,
          storeName
        });
        const headers = {
          ...baseHeaders,
          ...extraHeaders
        };
        if (method === "put") {
          headers["cache-control"] = "max-age=0, stale-while-revalidate=60";
        }
        const options = {
          body,
          headers,
          method
        };
        if (body instanceof ReadableStream) {
          options.duplex = "half";
        }
        return fetchAndRetry(this.fetch, url, options);
      }
    }, "Client");
    getClientOptions = /* @__PURE__ */ __name((options, contextOverride) => {
      const context = contextOverride ?? getEnvironmentContext();
      const siteID = context.siteID ?? options.siteID;
      const token = context.token ?? options.token;
      if (!siteID || !token) {
        throw new MissingBlobsEnvironmentError(["siteID", "token"]);
      }
      if (options.region !== void 0 && !isValidRegion(options.region)) {
        throw new InvalidBlobsRegionError(options.region);
      }
      const clientOptions = {
        apiURL: context.apiURL ?? options.apiURL,
        consistency: options.consistency,
        edgeURL: context.edgeURL ?? options.edgeURL,
        fetch: options.fetch,
        region: options.region,
        siteID,
        token,
        uncachedEdgeURL: context.uncachedEdgeURL ?? options.uncachedEdgeURL
      };
      return clientOptions;
    }, "getClientOptions");
  }
});

// ../node_modules/@netlify/blobs/dist/main.js
var main_exports = {};
__export(main_exports, {
  connectLambda: () => connectLambda,
  getDeployStore: () => getDeployStore,
  getStore: () => getStore,
  listStores: () => listStores,
  setEnvironmentContext: () => setEnvironmentContext
});
function listStores(options = {}) {
  const context = getEnvironmentContext();
  const clientOptions = getClientOptions(options, context);
  const client = new Client(clientOptions);
  const iterator = getListIterator(client, SITE_STORE_PREFIX);
  if (options.paginate) {
    return iterator;
  }
  return collectIterator(iterator).then((results) => ({ stores: results.flatMap((page) => page.stores) }));
}
var connectLambda, DEPLOY_STORE_PREFIX, LEGACY_STORE_INTERNAL_PREFIX, SITE_STORE_PREFIX, Store, getDeployStore, getStore, formatListStoreResponse, getListIterator;
var init_main = __esm({
  "../node_modules/@netlify/blobs/dist/main.js"() {
    init_functionsRoutes_0_11906810989803773();
    init_chunk_GUEW34CP();
    connectLambda = /* @__PURE__ */ __name((event) => {
      const rawData = base64Decode(event.blobs);
      const data = JSON.parse(rawData);
      const environmentContext = {
        deployID: event.headers["x-nf-deploy-id"],
        edgeURL: data.url,
        siteID: event.headers["x-nf-site-id"],
        token: data.token
      };
      setEnvironmentContext(environmentContext);
    }, "connectLambda");
    DEPLOY_STORE_PREFIX = "deploy:";
    LEGACY_STORE_INTERNAL_PREFIX = "netlify-internal/legacy-namespace/";
    SITE_STORE_PREFIX = "site:";
    Store = /* @__PURE__ */ __name(class _Store {
      constructor(options) {
        this.client = options.client;
        if ("deployID" in options) {
          _Store.validateDeployID(options.deployID);
          let name = DEPLOY_STORE_PREFIX + options.deployID;
          if (options.name) {
            name += `:${options.name}`;
          }
          this.name = name;
        } else if (options.name.startsWith(LEGACY_STORE_INTERNAL_PREFIX)) {
          const storeName = options.name.slice(LEGACY_STORE_INTERNAL_PREFIX.length);
          _Store.validateStoreName(storeName);
          this.name = storeName;
        } else {
          _Store.validateStoreName(options.name);
          this.name = SITE_STORE_PREFIX + options.name;
        }
      }
      async delete(key) {
        const res = await this.client.makeRequest({ key, method: "delete", storeName: this.name });
        if (![200, 204, 404].includes(res.status)) {
          throw new BlobsInternalError(res);
        }
      }
      async get(key, options) {
        const { consistency, type } = options ?? {};
        const res = await this.client.makeRequest({ consistency, key, method: "get", storeName: this.name });
        if (res.status === 404) {
          return null;
        }
        if (res.status !== 200) {
          throw new BlobsInternalError(res);
        }
        if (type === void 0 || type === "text") {
          return res.text();
        }
        if (type === "arrayBuffer") {
          return res.arrayBuffer();
        }
        if (type === "blob") {
          return res.blob();
        }
        if (type === "json") {
          return res.json();
        }
        if (type === "stream") {
          return res.body;
        }
        throw new BlobsInternalError(res);
      }
      async getMetadata(key, { consistency } = {}) {
        const res = await this.client.makeRequest({ consistency, key, method: "head", storeName: this.name });
        if (res.status === 404) {
          return null;
        }
        if (res.status !== 200 && res.status !== 304) {
          throw new BlobsInternalError(res);
        }
        const etag = res?.headers.get("etag") ?? void 0;
        const metadata = getMetadataFromResponse(res);
        const result = {
          etag,
          metadata
        };
        return result;
      }
      async getWithMetadata(key, options) {
        const { consistency, etag: requestETag, type } = options ?? {};
        const headers = requestETag ? { "if-none-match": requestETag } : void 0;
        const res = await this.client.makeRequest({
          consistency,
          headers,
          key,
          method: "get",
          storeName: this.name
        });
        if (res.status === 404) {
          return null;
        }
        if (res.status !== 200 && res.status !== 304) {
          throw new BlobsInternalError(res);
        }
        const responseETag = res?.headers.get("etag") ?? void 0;
        const metadata = getMetadataFromResponse(res);
        const result = {
          etag: responseETag,
          metadata
        };
        if (res.status === 304 && requestETag) {
          return { data: null, ...result };
        }
        if (type === void 0 || type === "text") {
          return { data: await res.text(), ...result };
        }
        if (type === "arrayBuffer") {
          return { data: await res.arrayBuffer(), ...result };
        }
        if (type === "blob") {
          return { data: await res.blob(), ...result };
        }
        if (type === "json") {
          return { data: await res.json(), ...result };
        }
        if (type === "stream") {
          return { data: res.body, ...result };
        }
        throw new Error(`Invalid 'type' property: ${type}. Expected: arrayBuffer, blob, json, stream, or text.`);
      }
      list(options = {}) {
        const iterator = this.getListIterator(options);
        if (options.paginate) {
          return iterator;
        }
        return collectIterator(iterator).then(
          (items) => items.reduce(
            (acc, item) => ({
              blobs: [...acc.blobs, ...item.blobs],
              directories: [...acc.directories, ...item.directories]
            }),
            { blobs: [], directories: [] }
          )
        );
      }
      async set(key, data, { metadata } = {}) {
        _Store.validateKey(key);
        const res = await this.client.makeRequest({
          body: data,
          key,
          metadata,
          method: "put",
          storeName: this.name
        });
        if (res.status !== 200) {
          throw new BlobsInternalError(res);
        }
      }
      async setJSON(key, data, { metadata } = {}) {
        _Store.validateKey(key);
        const payload = JSON.stringify(data);
        const headers = {
          "content-type": "application/json"
        };
        const res = await this.client.makeRequest({
          body: payload,
          headers,
          key,
          metadata,
          method: "put",
          storeName: this.name
        });
        if (res.status !== 200) {
          throw new BlobsInternalError(res);
        }
      }
      static formatListResultBlob(result) {
        if (!result.key) {
          return null;
        }
        return {
          etag: result.etag,
          key: result.key
        };
      }
      static validateKey(key) {
        if (key === "") {
          throw new Error("Blob key must not be empty.");
        }
        if (key.startsWith("/") || key.startsWith("%2F")) {
          throw new Error("Blob key must not start with forward slash (/).");
        }
        if (new TextEncoder().encode(key).length > 600) {
          throw new Error(
            "Blob key must be a sequence of Unicode characters whose UTF-8 encoding is at most 600 bytes long."
          );
        }
      }
      static validateDeployID(deployID) {
        if (!/^\w{1,24}$/.test(deployID)) {
          throw new Error(`'${deployID}' is not a valid Netlify deploy ID.`);
        }
      }
      static validateStoreName(name) {
        if (name.includes("/") || name.includes("%2F")) {
          throw new Error("Store name must not contain forward slashes (/).");
        }
        if (new TextEncoder().encode(name).length > 64) {
          throw new Error(
            "Store name must be a sequence of Unicode characters whose UTF-8 encoding is at most 64 bytes long."
          );
        }
      }
      getListIterator(options) {
        const { client, name: storeName } = this;
        const parameters = {};
        if (options?.prefix) {
          parameters.prefix = options.prefix;
        }
        if (options?.directories) {
          parameters.directories = "true";
        }
        return {
          [Symbol.asyncIterator]() {
            let currentCursor = null;
            let done = false;
            return {
              async next() {
                if (done) {
                  return { done: true, value: void 0 };
                }
                const nextParameters = { ...parameters };
                if (currentCursor !== null) {
                  nextParameters.cursor = currentCursor;
                }
                const res = await client.makeRequest({
                  method: "get",
                  parameters: nextParameters,
                  storeName
                });
                let blobs = [];
                let directories = [];
                if (![200, 204, 404].includes(res.status)) {
                  throw new BlobsInternalError(res);
                }
                if (res.status === 404) {
                  done = true;
                } else {
                  const page = await res.json();
                  if (page.next_cursor) {
                    currentCursor = page.next_cursor;
                  } else {
                    done = true;
                  }
                  blobs = (page.blobs ?? []).map(_Store.formatListResultBlob).filter(Boolean);
                  directories = page.directories ?? [];
                }
                return {
                  done: false,
                  value: {
                    blobs,
                    directories
                  }
                };
              }
            };
          }
        };
      }
    }, "_Store");
    getDeployStore = /* @__PURE__ */ __name((input = {}) => {
      const context = getEnvironmentContext();
      const options = typeof input === "string" ? { name: input } : input;
      const deployID = options.deployID ?? context.deployID;
      if (!deployID) {
        throw new MissingBlobsEnvironmentError(["deployID"]);
      }
      const clientOptions = getClientOptions(options, context);
      if (!clientOptions.region) {
        if (clientOptions.edgeURL || clientOptions.uncachedEdgeURL) {
          if (!context.primaryRegion) {
            throw new Error(
              "When accessing a deploy store, the Netlify Blobs client needs to be configured with a region, and one was not found in the environment. To manually set the region, set the `region` property in the `getDeployStore` options. If you are using the Netlify CLI, you may have an outdated version; run `npm install -g netlify-cli@latest` to update and try again."
            );
          }
          clientOptions.region = context.primaryRegion;
        } else {
          clientOptions.region = REGION_AUTO;
        }
      }
      const client = new Client(clientOptions);
      return new Store({ client, deployID, name: options.name });
    }, "getDeployStore");
    getStore = /* @__PURE__ */ __name((input) => {
      if (typeof input === "string") {
        const clientOptions = getClientOptions({});
        const client = new Client(clientOptions);
        return new Store({ client, name: input });
      }
      if (typeof input?.name === "string") {
        const { name } = input;
        const clientOptions = getClientOptions(input);
        if (!name) {
          throw new MissingBlobsEnvironmentError(["name"]);
        }
        const client = new Client(clientOptions);
        return new Store({ client, name });
      }
      if (typeof input?.deployID === "string") {
        const clientOptions = getClientOptions(input);
        const { deployID } = input;
        if (!deployID) {
          throw new MissingBlobsEnvironmentError(["deployID"]);
        }
        const client = new Client(clientOptions);
        return new Store({ client, deployID });
      }
      throw new Error(
        "The `getStore` method requires the name of the store as a string or as the `name` property of an options object"
      );
    }, "getStore");
    __name(listStores, "listStores");
    formatListStoreResponse = /* @__PURE__ */ __name((stores) => stores.filter((store2) => !store2.startsWith(DEPLOY_STORE_PREFIX)).map((store2) => store2.startsWith(SITE_STORE_PREFIX) ? store2.slice(SITE_STORE_PREFIX.length) : store2), "formatListStoreResponse");
    getListIterator = /* @__PURE__ */ __name((client, prefix) => {
      const parameters = {
        prefix
      };
      return {
        [Symbol.asyncIterator]() {
          let currentCursor = null;
          let done = false;
          return {
            async next() {
              if (done) {
                return { done: true, value: void 0 };
              }
              const nextParameters = { ...parameters };
              if (currentCursor !== null) {
                nextParameters.cursor = currentCursor;
              }
              const res = await client.makeRequest({
                method: "get",
                parameters: nextParameters
              });
              if (res.status === 404) {
                return { done: true, value: void 0 };
              }
              const page = await res.json();
              if (page.next_cursor) {
                currentCursor = page.next_cursor;
              } else {
                done = true;
              }
              return {
                done: false,
                value: {
                  ...page,
                  stores: formatListStoreResponse(page.stores)
                }
              };
            }
          };
        }
      };
    }, "getListIterator");
  }
});

// ../netlify/lib/cache.ts
async function store() {
  if (impl !== void 0)
    return impl;
  try {
    const { getStore: getStore2 } = await Promise.resolve().then(() => (init_main(), main_exports));
    const s = getStore2("lastgood");
    return { get: (k) => s.get(k, { type: "json" }), set: (k, v) => s.setJSON(k, v) };
  } catch {
    return null;
  }
}
async function withLastGood(key, maxFreshMs, produce) {
  const s = await store();
  if (s) {
    const c = await s.get(key).catch(() => null);
    if (c && Date.now() - c.savedAt < maxFreshMs)
      return { data: c.data, stale: false, savedAt: c.savedAt };
    try {
      const data = await produce();
      const savedAt = Date.now();
      await s.set(key, { data, savedAt }).catch(() => void 0);
      return { data, stale: false, savedAt };
    } catch (e) {
      if (c)
        return { data: c.data, stale: true, savedAt: c.savedAt, error: String(e instanceof Error ? e.message : e) };
      throw e;
    }
  }
  return { data: await produce(), stale: false, savedAt: Date.now() };
}
var impl, setStoreImpl;
var init_cache = __esm({
  "../netlify/lib/cache.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    setStoreImpl = /* @__PURE__ */ __name((s) => {
      impl = s;
    }, "setStoreImpl");
    __name(store, "store");
    __name(withLastGood, "withLastGood");
  }
});

// ../netlify/functions/lake.mts
var lake_default;
var init_lake = __esm({
  "../netlify/functions/lake.mts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_alplakes();
    init_location();
    init_http();
    init_cache();
    lake_default = /* @__PURE__ */ __name(async (req) => {
      const q = new URL(req.url).searchParams;
      const depth = Math.min(30, Math.max(0, Number(q.get("depth") ?? 1) || 1));
      const lat = Number(q.get("lat") ?? LAKE_MODEL_POINT.lat);
      const lng = Number(q.get("lng") ?? LAKE_MODEL_POINT.lng);
      const model = ["delft3d-flow", "mitgcm", "simstrat"].find((m) => m === q.get("model")) ?? "delft3d-flow";
      const lakeKey = q.get("key") ?? "zurich";
      if (!/^[a-z]{3,45}$/.test(lakeKey))
        return json({ error: "unsupported lake" }, 400);
      if (!(lat > 45.8 && lat < 47.9 && lng > 5.9 && lng < 10.6))
        return json({ error: "outside range" }, 400);
      const key = model === "simstrat" ? `lake1d-${lakeKey}-${depth}` : `lake-${lat.toFixed(3)}-${lng.toFixed(3)}-${depth}${lakeKey === "zurich" ? "" : "-" + lakeKey}`;
      try {
        const r = await withLastGood(key, 2 * 36e5, async () => {
          const now2 = Date.now();
          const start = Math.floor((now2 - 24 * 36e5) / 108e5) * 108e5;
          const span = `${alplakesTime(start)}/${alplakesTime(start + 6 * 864e5)}`;
          const url = model === "simstrat" ? `${ALPLAKES_BASE}/simulations/1d/point/simstrat/${lakeKey}/${span}/${depth}` : `${ALPLAKES_BASE}/simulations/point/${model}/${lakeKey}/${span}/${depth}/${lat}/${lng}`;
          return (await upstream(url, 9e3)).json();
        });
        return json({ source: `Eawag Alplakes ${model} (${lakeKey})`, fetchedAt: r.savedAt, stale: r.stale, raw: r.data }, 200, 900);
      } catch (e) {
        return json({ error: String(e instanceof Error ? e.message : e) }, 502);
      }
    }, "default");
  }
});

// ../src/data/levelStations.ts
var LEVEL_STATIONS;
var init_levelStations = __esm({
  "../src/data/levelStations.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    LEVEL_STATIONS = [
      ["2043", "Berlingen", "Bodensee, Untersee", 9.01757, 47.67547],
      ["2074", "Brissago", "Lago Maggiore", 8.7109, 46.11812],
      ["2025", "Brunnen", "Vierwaldst\xE4ttersee", 8.60378, 46.99347],
      ["2026", "Chillon", "Lac L\xE9man", 6.92775, 46.41461],
      ["2137", "Gelfingen", "Baldeggersee", 8.2664, 47.20986],
      ["2028", "Gen\xE8ve, S\xE9cheron", "Lac L\xE9man", 6.15236, 46.21864],
      ["2154", "Grandson", "Lac de Neuch\xE2tel", 6.64237, 46.80578],
      ["2082", "Greifensee", "Greifensee", 8.67354, 47.36521],
      ["2484", "Lauerz, Chlostermatt", "Lauerzersee", 8.59664, 47.03096],
      ["2007", "Le Pont", "Lac de Joux", 6.32402, 46.66534],
      ["2057", "Les Brenets", "Lac des Brenets", 6.70858, 47.08261],
      ["2208", "Ligerz, Klein Twann", "Bielersee", 7.1531, 47.09168],
      ["2022", "Locarno", "Lago Maggiore", 8.80429, 46.16363],
      ["2207", "Luzern", "Vierwaldst\xE4ttersee", 8.31982, 47.05488],
      ["2097", "Meisterschwanden", "Hallwilersee", 8.22033, 47.29577],
      ["2101", "Melide, Ferrera", "Lago di Lugano", 8.94889, 45.96629],
      ["2118", "Murg", "Walensee", 9.21002, 47.11338],
      ["2004", "Murten", "Murtensee", 7.11692, 46.93075],
      ["2642", "Neuch\xE2tel, Nid-du-Cr\xF4", "Lac de Neuch\xE2tel", 6.95104, 46.9965],
      ["2081", "Pf\xE4ffikon", "Pf\xE4ffikersee", 8.77863, 47.36404],
      ["2021", "Ponte Tresa", "Lago di Lugano", 8.86032, 45.96879],
      ["2023", "Ringgenberg", "Brienzersee", 7.97554, 46.72993],
      ["2032", "Romanshorn", "Bodensee, Obersee", 9.38099, 47.56479],
      ["2088", "Sarnen", "Sarnersee", 8.24242, 46.88772],
      ["2014", "Schmerikon", "Z\xFCrichsee", 8.94008, 47.22477],
      ["2168", "Sempach", "Sempachersee", 8.18917, 47.13429],
      ["2072", "Sils Baselgia", "Silsersee", 9.75322, 46.43435],
      ["2073", "Silvaplana", "Silvaplanersee", 9.80238, 46.46007],
      ["2093", "Spiez", "Thunersee", 7.66456, 46.69674],
      ["2027", "St-Prex", "Lac L\xE9man", 6.46114, 46.4828],
      ["2066", "St. Moritz", "St. Moritzersee", 9.84806, 46.49753],
      ["2031", "Unter\xE4geri", "Aegerisee", 8.59183, 47.13797],
      ["2017", "Zug", "Zugersee", 8.51432, 47.16787],
      ["2209", "Z\xFCrich", "Z\xFCrichsee", 8.55046, 47.35477]
    ].map(([id, name, water, lng, lat]) => ({ id, name, water, lng, lat }));
  }
});

// ../netlify/functions/level.mts
async function sparql(q) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 9e3);
  try {
    const r = await fetch("https://lindas.admin.ch/query", {
      method: "POST",
      signal: ctl.signal,
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/sparql-results+json" },
      body: new URLSearchParams({ query: q })
    });
    if (!r.ok)
      throw new Error(`LINDAS HTTP ${r.status}`);
    const j = await r.json();
    return j.results.bindings.map((b) => [b.p.value, b.o.value]);
  } finally {
    clearTimeout(t);
  }
}
var Q, Q2, ALLOWED, pick, level_default;
var init_level = __esm({
  "../netlify/functions/level.mts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_levelStations();
    init_http();
    init_cache();
    Q = /* @__PURE__ */ __name((st) => `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/lake/observation/${st}> ?p ?o }`, "Q");
    Q2 = /* @__PURE__ */ __name((st) => `SELECT ?p ?o WHERE { <https://environment.ld.admin.ch/foen/hydro/station/${st}> ?p ?o }`, "Q2");
    ALLOWED = LEVEL_STATIONS.map((s) => s.id);
    __name(sparql, "sparql");
    pick = /* @__PURE__ */ __name((rows, suffix) => rows.find(([p]) => p.toLowerCase().endsWith(suffix.toLowerCase()))?.[1] ?? null, "pick");
    level_default = /* @__PURE__ */ __name(async (req) => {
      const STATION = new URL(req.url).searchParams.get("station") ?? "2209";
      if (!ALLOWED.includes(STATION))
        return json({ error: "station" }, 400);
      try {
        const r = await withLastGood(`level-${STATION}`, 10 * 6e4, async () => {
          const [obs, st] = await Promise.all([sparql(Q(STATION)), sparql(Q2(STATION)).catch(() => [])]);
          const level = Number(pick(obs, "waterLevel"));
          const time = pick(obs, "measurementTime");
          if (!Number.isFinite(level) || level < 190 || level > 2e3)
            throw new Error("waterLevel not found");
          return { station: STATION, stationName: pick(st, "name"), level, time, raw: obs };
        });
        return json({ source: "BAFU Hydrologie via LINDAS", fetchedAt: r.savedAt, stale: r.stale, ...r.data }, 200, 600);
      } catch (e) {
        return json({ error: String(e instanceof Error ? e.message : e) }, 502);
      }
    }, "default");
  }
});

// ../src/services/meteoswiss.ts
function parseSmnTime(s) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/.exec(s.trim());
  if (!m)
    return null;
  return Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
}
function parseSmnCsv(csv) {
  const lines = csv.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (lines.length < 2)
    return [];
  const head = lines[0].split(";").map((h) => h.trim());
  const idx = /* @__PURE__ */ __name((k) => head.indexOf(k), "idx");
  const iT = idx("reference_timestamp");
  const iS = idx("station_abbr");
  if (iT < 0 || iS < 0)
    throw new Error("SMN CSV: unerwartetes Format (Spalten fehlen)");
  const col = /* @__PURE__ */ __name((cells, k) => {
    const i = idx(k);
    return i >= 0 ? num(cells[i]) : null;
  }, "col");
  const out = [];
  for (const line of lines.slice(1)) {
    const c = line.split(";");
    const t = parseSmnTime(c[iT] ?? "");
    if (t == null)
      continue;
    out.push({
      station: c[iS],
      t,
      temperature: col(c, "tre200s0"),
      humidity: col(c, "ure200s0"),
      pressure: col(c, "prestas0"),
      windSpeed: col(c, "fu3010z0"),
      windGust: col(c, "fu3010z1"),
      windDir: col(c, "dkl010z0"),
      precip10: col(c, "rre150z0")
    });
  }
  return out.sort((a, b) => a.t - b.t);
}
var SMN_URL, num;
var init_meteoswiss = __esm({
  "../src/services/meteoswiss.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    SMN_URL = /* @__PURE__ */ __name((station, kind = "now") => `https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${station.toLowerCase()}/ogd-smn_${station.toLowerCase()}_t_${kind}.csv`, "SMN_URL");
    __name(parseSmnTime, "parseSmnTime");
    num = /* @__PURE__ */ __name((s) => {
      if (s == null || s.trim() === "" || s.trim() === "-")
        return null;
      const v = Number(s);
      return Number.isFinite(v) ? v : null;
    }, "num");
    __name(parseSmnCsv, "parseSmnCsv");
  }
});

// ../netlify/functions/observations.mts
var observations_default;
var init_observations = __esm({
  "../netlify/functions/observations.mts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_meteoswiss();
    init_http();
    init_cache();
    observations_default = /* @__PURE__ */ __name(async (req) => {
      const st = (new URL(req.url).searchParams.get("station") ?? "WAE").toUpperCase();
      if (!/^[A-Z0-9]{3}$/.test(st))
        return json({ error: "station" }, 400);
      try {
        const r = await withLastGood(st === "WAE" ? "obs-wae" : `obs-${st}`, 4 * 6e4, async () => {
          const obs = parseSmnCsv(await (await upstream(SMN_URL(st, "now"))).text());
          if (!obs.length)
            throw new Error("empty CSV");
          return obs.filter((o) => o.t >= Date.now() - 24 * 36e5);
        });
        return json({ source: `MeteoSchweiz SwissMetNet ${st} (OGD)`, station: st, fetchedAt: r.savedAt, stale: r.stale, error: r.error, observations: r.data }, 200, 120);
      } catch (e) {
        return json({ error: String(e instanceof Error ? e.message : e) }, 502);
      }
    }, "default");
  }
});

// ../src/data/gear.ts
var SHOP_MIN_CHF, GEAR;
var init_gear = __esm({
  "../src/data/gear.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    SHOP_MIN_CHF = 30;
    GEAR = [
      { id: "rod-wxm500-240", name: "Spinnrute WXM 500 Barsch 2,40 m M/MH 7\u201330 g", kind: "rod", chf: 94.9 },
      { id: "reel-wxm100-2500", name: "Rolle Spinnfischen WXM 100 2500", kind: "reel", chf: 29.9 },
      { id: "braid-tx4", name: "Multifilschnur TX4 khaki Spinnfischen", kind: "braid", chf: 10.9 },
      { id: "braid-tx8", name: "Multifilschnur TX8 8 Fasern grau Spinnfischen", kind: "braid", chf: 20.9 },
      { id: "fluoro-soft", name: "Angelschnur Fluorocarbon 100 % Soft", kind: "fluoro", chf: 6.9 },
      { id: "fluoro-hard", name: "Angelschnur Fluorocarbon 100 % Hard", kind: "fluoro", chf: 6.9 },
      { id: "ds-weights", name: "Box mit Drop-Shot-Bleien", kind: "dsweight", chf: 5.9 },
      { id: "ds-hooks", name: "Wacky- & Dropshot-Angelhaken, 5er-Pack", kind: "hook", chf: 5.9 },
      { id: "jig-box", name: "TP-Box \u2013 Sortiment an Jigk\xF6pfen", kind: "jighead", chf: 9.4 },
      { id: "jig-mogami-15", name: "Jigkopf TP Mogami 120 15 g, 2 St\xFCck", kind: "jighead", chf: 1.9 },
      { id: "shad-box", name: "Gummifisch-Box SB S", kind: "softbait", chf: 12.9 },
      { id: "shadtex-100", name: "Gummifisch Shadtex 100", kind: "softbait", chf: 5.9 },
      { id: "shadtex-130", name: "Gummifisch Shadtex 130", kind: "softbait", chf: 6.9 },
      { id: "natori", name: "Set Gummifische montiert Natori SHD 105 / GRB 110", kind: "shadset", chf: 9.4 },
      { id: "steel-19", name: "Stahlvorfach Resifight 19 Wirbel+Snap, 3 Stk.", kind: "leader", chf: 4.9 }
    ];
  }
});

// lib/billing.ts
async function ensureCode(DB, u) {
  if (u.ref_code)
    return u.ref_code;
  const base = (ascii(u.name).slice(0, 5) || "FISCH").padEnd(4, "X");
  for (let i = 0; i < 20; i++) {
    const code2 = base + String(10 + Math.floor(Math.random() * 90));
    const taken = await DB.prepare("SELECT 1 FROM users WHERE ref_code = ?").bind(code2).first();
    if (!taken) {
      await DB.prepare("UPDATE users SET ref_code = ? WHERE id = ?").bind(code2, u.id).run();
      return code2;
    }
  }
  const code = base + rid(3).toUpperCase().replace(/[^A-Z0-9]/g, "7");
  await DB.prepare("UPDATE users SET ref_code = ? WHERE id = ?").bind(code, u.id).run();
  return code;
}
async function claimCode(DB, u, raw) {
  const code = clean(raw, 16).toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code))
    return "code";
  if (u.referred_by)
    return "already";
  if (now() - u.created > CODE_WINDOW_DAYS * DAY)
    return "too_late";
  if (u.sub_status === "active")
    return "already_paying";
  const r = await DB.prepare("SELECT id, google_sub, stripe_customer FROM users WHERE ref_code = ?").bind(code).first();
  if (!r)
    return "unknown";
  if (r.id === u.id || r.google_sub && r.google_sub === u.google_sub)
    return "self";
  await DB.prepare("UPDATE users SET referred_by = ? WHERE id = ?").bind(r.id, u.id).run();
  return null;
}
async function balances(DB, userId) {
  const rows = (await DB.prepare("SELECT amount_rp, available_at FROM ledger WHERE user_id = ?").bind(userId).all()).results;
  const t = now();
  const available = rows.filter((r) => r.available_at <= t).reduce((a, r) => a + r.amount_rp, 0);
  const pending = rows.filter((r) => r.available_at > t).reduce((a, r) => a + r.amount_rp, 0);
  return { available: Math.max(0, available), pending: Math.max(0, pending) };
}
async function stripe(env, path, form) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString()
  });
  const j = await r.json();
  if (!r.ok)
    throw new Error(String(j.error?.message ?? r.status));
  return j;
}
async function verifyStripe(body, header, secret, at = Date.now()) {
  if (!header)
    return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const ts = Number(parts.t);
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!ts || !sigs.length || Math.abs(at / 1e3 - ts) > 300)
    return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}.${body}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && [...s].reduce((d, c, i) => d | c.charCodeAt(0) ^ hex.charCodeAt(i), 0) === 0);
}
async function creditPayment(DB, friend, invoiceId, amountRp, fp = null) {
  if (!friend.referred_by || amountRp <= 0)
    return;
  const at = now();
  if (fp) {
    const clash = await DB.prepare("SELECT 1 FROM users WHERE pay_fp = ? AND id != ? AND (id = ? OR referred_by = ?) LIMIT 1").bind(fp, friend.id, friend.referred_by, friend.referred_by).first();
    if (clash) {
      await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, 0, ?, ?, ?, ?, ?)").bind(rid(10), friend.referred_by, "blocked_same_card", invoiceId, friend.id, at, at).run();
      return;
    }
  }
  await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(rid(10), friend.referred_by, Math.round(amountRp * REF_PCT), "referral", invoiceId, friend.id, at, at + HOLD_DAYS * DAY).run();
  const had = await DB.prepare("SELECT 1 FROM ledger WHERE user_id = ? AND kind = 'welcome'").bind(friend.id).first();
  if (!had)
    await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(rid(10), friend.id, WELCOME_RP, "welcome", invoiceId, friend.referred_by, at, at + HOLD_DAYS * DAY).run();
}
async function reversePayment(DB, invoiceId) {
  const rows = (await DB.prepare("SELECT user_id, amount_rp, kind, friend_id, available_at FROM ledger WHERE source = ? AND kind IN ('referral', 'welcome')").bind(invoiceId).all()).results;
  for (const r of rows)
    await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, friend_id, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(rid(10), r.user_id, -r.amount_rp, "reversal", `${r.kind}:${invoiceId}`, r.friend_id, now(), r.available_at).run();
}
async function billing(req, env, path) {
  const [area, a1] = path;
  const DB = env.DB;
  const m = req.method;
  const stripeOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_YEARLY && env.STRIPE_PRICE_MONTHLY);
  const app = env.APP_URL ?? new URL(req.url).origin;
  if (area === "billing" && a1 === "webhook" && m === "POST") {
    if (!env.STRIPE_WEBHOOK_SECRET)
      return err(503, "webhook not configured");
    const body = await req.text();
    if (!await verifyStripe(body, req.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET))
      return err(400, "bad signature");
    const ev = JSON.parse(body);
    const o = ev.data.object;
    const byCustomer = /* @__PURE__ */ __name((c) => typeof c === "string" ? DB.prepare("SELECT * FROM users WHERE stripe_customer = ?").bind(c).first() : Promise.resolve(null), "byCustomer");
    if (ev.type === "checkout.session.completed" && o.mode === "payment") {
      const orderId = String(o.metadata?.order_id ?? "");
      if (orderId && o.payment_status === "paid")
        await DB.prepare("UPDATE orders SET status = 'new' WHERE id = ? AND status = 'awaiting_payment'").bind(orderId).run();
    } else if (ev.type === "checkout.session.expired" && o.mode === "payment") {
      const orderId = String(o.metadata?.order_id ?? "");
      const ord = orderId ? await DB.prepare("SELECT id, user_id FROM orders WHERE id = ? AND status = 'awaiting_payment'").bind(orderId).first() : null;
      if (ord) {
        await DB.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").bind(ord.id).run();
        const used = await DB.prepare("SELECT COALESCE(SUM(amount_rp), 0) AS s FROM ledger WHERE source = ? AND kind = 'order'").bind(ord.id).first();
        if ((used?.s ?? 0) < 0)
          await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(rid(10), ord.user_id, -used.s, "order_refund", ord.id, now(), now()).run();
      }
    } else if (ev.type === "checkout.session.completed") {
      const uid = String(o.client_reference_id ?? "");
      if (uid && typeof o.customer === "string")
        await DB.prepare("UPDATE users SET stripe_customer = ?, sub_status = CASE WHEN sub_status = 'active' THEN 'active' ELSE 'trial' END WHERE id = ?").bind(o.customer, uid).run();
    } else if (ev.type === "invoice.paid") {
      const u = await byCustomer(o.customer);
      const amount = Number(o.amount_paid ?? 0);
      if (u && amount > 0) {
        const chargeId = typeof o.charge === "string" ? o.charge : null;
        let fp = null;
        if (chargeId && env.STRIPE_SECRET_KEY) {
          try {
            const ch = await (await fetch(`https://api.stripe.com/v1/charges/${chargeId}`, { headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } })).json();
            fp = ch.payment_method_details?.card?.fingerprint ?? null;
          } catch {
            fp = null;
          }
        }
        await DB.prepare("INSERT OR IGNORE INTO payments (invoice_id, charge_id, user_id, amount_rp, fp, created) VALUES (?, ?, ?, ?, ?, ?)").bind(String(o.id), chargeId, u.id, amount, fp, now()).run();
        await DB.prepare("UPDATE users SET sub_status = 'active', pay_fp = COALESCE(?, pay_fp) WHERE id = ?").bind(fp, u.id).run();
        await creditPayment(DB, { ...u, pay_fp: fp ?? u.pay_fp }, String(o.id), amount, fp ?? u.pay_fp ?? null);
      }
    } else if (ev.type === "charge.refunded" || ev.type === "charge.dispute.created") {
      const chargeId = ev.type === "charge.refunded" ? String(o.id ?? "") : String(o.charge ?? "");
      const byCharge = chargeId ? await DB.prepare("SELECT invoice_id FROM payments WHERE charge_id = ?").bind(chargeId).first() : null;
      const inv = byCharge?.invoice_id ?? (typeof o.invoice === "string" ? o.invoice : null);
      if (inv)
        await reversePayment(DB, inv);
    } else if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
      const u = await byCustomer(o.customer);
      if (u) {
        const st = String(o.status ?? "");
        const status = ev.type === "customer.subscription.deleted" ? "canceled" : st === "trialing" ? "trial" : st === "active" ? "active" : st === "past_due" || st === "unpaid" ? "past_due" : "canceled";
        const until = Number((st === "trialing" ? o.trial_end : null) ?? o.current_period_end ?? o.items?.data?.[0]?.current_period_end ?? 0) * 1e3 || null;
        const interval = o.items?.data?.[0]?.price?.recurring?.interval;
        await DB.prepare("UPDATE users SET sub_status = ?, sub_until = ?, sub_plan = COALESCE(?, sub_plan) WHERE id = ?").bind(status, until, interval === "year" ? "yearly" : interval === "month" ? "monthly" : null, u.id).run();
      }
    }
    return J({ received: true });
  }
  const me = await currentUser(env, req);
  if (!me)
    return err(401, "not signed in");
  if (area === "wallet" && m === "GET") {
    const code = await ensureCode(DB, me);
    const b = await balances(DB, me.id);
    const friends = (await DB.prepare("SELECT name, sub_status, sub_plan FROM users WHERE referred_by = ? ORDER BY created DESC LIMIT 200").bind(me.id).all()).results;
    const active = friends.filter((f) => f.sub_status === "active");
    const perMonthRp = active.reduce((a, f) => a + (f.sub_plan === "yearly" ? 0 : Math.round(1495 * REF_PCT)), 0);
    return J({
      code,
      link: `${app}/r/${code}`,
      availableRp: b.available,
      pendingRp: b.pending,
      minOrderRp: SHOP_MIN_CHF * 100,
      friends: friends.map((f) => ({ name: f.name.split(/\s+/)[0], status: f.sub_status })),
      activeFriends: active.length,
      monthlyRp: perMonthRp,
      canClaim: !me.referred_by && now() - me.created <= CODE_WINDOW_DAYS * DAY && me.sub_status !== "active"
    });
  }
  if (area === "referral" && m === "POST") {
    const b = await req.json().catch(() => ({}));
    const e = await claimCode(DB, me, String(b.code ?? ""));
    return e ? err(400, e) : J({ ok: true });
  }
  if (area === "billing" && a1 === "checkout" && m === "POST") {
    if (!stripeOn)
      return err(503, "billing not configured");
    const b = await req.json().catch(() => ({}));
    const price = b.plan === "monthly" ? env.STRIPE_PRICE_MONTHLY : env.STRIPE_PRICE_YEARLY;
    const form = {
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "7",
      "subscription_data[metadata][user_id]": me.id,
      payment_method_collection: "always",
      client_reference_id: me.id,
      success_url: `${app}/?trial=started`,
      cancel_url: `${app}/?trial=cancelled`,
      locale: "auto"
    };
    if (me.stripe_customer)
      form.customer = me.stripe_customer;
    else if (me.email)
      form.customer_email = me.email;
    const s = await stripe(env, "checkout/sessions", form);
    return J({ url: s.url });
  }
  if (area === "billing" && a1 === "portal" && m === "POST") {
    if (!stripeOn || !me.stripe_customer)
      return err(400, "no subscription");
    const s = await stripe(env, "billing_portal/sessions", { customer: me.stripe_customer, return_url: app });
    return J({ url: s.url });
  }
  if (area === "orders" && !a1 && m === "POST") {
    const b = await req.json().catch(() => ({}));
    const items = (b.items ?? []).filter((x) => GEAR.some((g) => g.id === x.id) && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 20);
    if (!items.length)
      return err(400, "items");
    const totalRp = Math.round(items.reduce((a, x) => a + GEAR.find((g) => g.id === x.id).chf * 100 * x.qty, 0));
    if (totalRp < SHOP_MIN_CHF * 100)
      return err(400, "minimum");
    const ad = b.address ?? {};
    const address = { name: clean(ad.name, 80), street: clean(ad.street, 120), zip: clean(ad.zip, 10), city: clean(ad.city, 60), phone: clean(ad.phone, 20) };
    if (!address.name || !address.street || !/^\d{4}$/.test(address.zip) || !address.city)
      return err(400, "address");
    const bal = await balances(DB, me.id);
    const useRp = Math.min(bal.available, totalRp);
    const cardRp = totalRp - useRp;
    if (cardRp > 0 && !stripeOn)
      return J({ error: "needs_payment", missingRp: cardRp }, 402);
    const id = rid(8);
    const st = cardRp > 0 ? "awaiting_payment" : "new";
    await DB.batch([
      DB.prepare("INSERT INTO orders (id, user_id, items, total_rp, address, status, created) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, me.id, JSON.stringify(items), totalRp, JSON.stringify(address), st, now()),
      ...useRp > 0 ? [DB.prepare("INSERT INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(rid(10), me.id, -useRp, "order", id, now(), now())] : []
    ]);
    if (cardRp === 0)
      return J({ order: { id, totalRp, status: "new" } }, 201);
    const s = await stripe(env, "checkout/sessions", {
      mode: "payment",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "chf",
      "line_items[0][price_data][unit_amount]": String(cardRp),
      "line_items[0][price_data][product_data][name]": `Bisszyt \u2013 Bestellung ${id}`,
      "metadata[order_id]": id,
      client_reference_id: me.id,
      success_url: `${app}/?order=paid`,
      cancel_url: `${app}/?order=cancelled`,
      locale: "auto",
      ...me.stripe_customer ? { customer: me.stripe_customer } : me.email ? { customer_email: me.email } : {}
    });
    return J({ order: { id, totalRp, status: st, walletRp: useRp, cardRp }, payUrl: s.url }, 201);
  }
  if (area === "admin" && a1 === "orders" && path[2] && m === "PUT") {
    if (!isAdmin(env, me))
      return err(403, "forbidden");
    const b = await req.json().catch(() => ({}));
    if (!["new", "ordered", "shipped", "cancelled"].includes(String(b.status)))
      return err(400, "status");
    const o = await DB.prepare("SELECT * FROM orders WHERE id = ?").bind(path[2]).first();
    if (!o)
      return err(404, "not found");
    await DB.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(b.status, o.id).run();
    if (b.status === "cancelled" && o.status !== "cancelled") {
      const used = await DB.prepare("SELECT COALESCE(SUM(amount_rp), 0) AS s FROM ledger WHERE source = ? AND kind = 'order'").bind(o.id).first();
      if ((used?.s ?? 0) < 0)
        await DB.prepare("INSERT OR IGNORE INTO ledger (id, user_id, amount_rp, kind, source, created, available_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(rid(10), o.user_id, -used.s, "order_refund", o.id, now(), now()).run();
    }
    return J({ ok: true });
  }
  if (area === "admin" && a1 === "orders" && m === "GET") {
    if (!isAdmin(env, me))
      return err(403, "forbidden");
    const rows = (await DB.prepare("SELECT o.*, u.name AS u_name, u.email AS u_email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status != 'awaiting_payment' ORDER BY o.created DESC LIMIT 200").all()).results;
    return J({ orders: rows.map((r) => ({ ...r, items: JSON.parse(String(r.items)), address: JSON.parse(String(r.address)) })) });
  }
  return err(404, "not found");
}
var REF_PCT, WELCOME_RP, HOLD_DAYS, CODE_WINDOW_DAYS, DAY, ascii;
var init_billing = __esm({
  "lib/billing.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_gear();
    init_community();
    REF_PCT = 0.15;
    WELCOME_RP = 500;
    HOLD_DAYS = 14;
    CODE_WINDOW_DAYS = 7;
    DAY = 864e5;
    ascii = /* @__PURE__ */ __name((s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, ""), "ascii");
    __name(ensureCode, "ensureCode");
    __name(claimCode, "claimCode");
    __name(balances, "balances");
    __name(stripe, "stripe");
    __name(verifyStripe, "verifyStripe");
    __name(creditPayment, "creditPayment");
    __name(reversePayment, "reversePayment");
    __name(billing, "billing");
  }
});

// lib/webpush.ts
async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { publicKey: b64u(await crypto.subtle.exportKey("raw", k.publicKey)), privateJwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
async function vapidHeader(endpoint, v, subject, ttlSec = 12 * 3600) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1e3) + ttlSec, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", v.privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.publicKey}`;
}
async function encryptPayload(plain, p256dh, auth, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const uaPub = unb64u(p256dh);
  const authSecret = unb64u(auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(authSecret, ecdh, cat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(plain, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function sendPush(t, payload, v, subject, ttl = 6 * 3600) {
  const body = await encryptPayload(enc.encode(JSON.stringify(payload)), t.p256dh, t.auth);
  const r = await fetch(t.endpoint, {
    method: "POST",
    headers: { authorization: await vapidHeader(t.endpoint, v, subject), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(ttl), urgency: "normal" },
    body
  });
  return r.status;
}
var enc, b64u, unb64u, cat, hkdf;
var init_webpush = __esm({
  "lib/webpush.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    enc = new TextEncoder();
    b64u = /* @__PURE__ */ __name((b) => {
      const u = b instanceof Uint8Array ? b : new Uint8Array(b);
      let s = "";
      for (let i = 0; i < u.length; i++)
        s += String.fromCharCode(u[i]);
      return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }, "b64u");
    unb64u = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)), "unb64u");
    cat = /* @__PURE__ */ __name((...a) => {
      const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
      let i = 0;
      for (const x of a) {
        o.set(x, i);
        i += x.length;
      }
      return o;
    }, "cat");
    __name(newVapid, "newVapid");
    __name(vapidHeader, "vapidHeader");
    hkdf = /* @__PURE__ */ __name(async (salt, ikm, info, bytes) => {
      const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
      return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bytes * 8));
    }, "hkdf");
    __name(encryptPayload, "encryptPayload");
    __name(sendPush, "sendPush");
  }
});

// ../src/services/openmeteo.ts
function buildForecastUrl(lat, lng, days = 7, models = MODELS.map((m) => m.id)) {
  const p = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    hourly: HOURLY_VARS.join(","),
    models: models.join(","),
    forecast_days: String(days),
    wind_speed_unit: "kmh",
    temperature_unit: "celsius",
    precipitation_unit: "mm",
    timeformat: "unixtime",
    timezone: "GMT"
  });
  return `${OPEN_METEO_BASE}?${p.toString()}`;
}
function seriesFor(raw, v, model, single) {
  const h = raw.hourly;
  const key = `${v}_${model}`;
  if (Array.isArray(h[key]))
    return h[key];
  if (single && Array.isArray(h[v]))
    return h[v];
  return void 0;
}
function parseForecast(json2, models = MODELS.map((m) => m.id)) {
  const raw = RawSchema.parse(json2);
  const times = raw.hourly.time.map((s) => s * 1e3);
  const n = times.length;
  const single = models.length === 1;
  const series = models.map((model) => {
    const values = {};
    for (const v of HOURLY_VARS) {
      const arr = seriesFor(raw, v, model, single);
      if (arr && arr.length === n)
        values[v] = PRECEDING.has(v) ? [...arr.slice(1), null] : arr;
    }
    const ws = values.wind_speed_10m ?? [];
    const coverageH = ws.filter((x) => x != null).length;
    return { model, available: coverageH > 0, coverageH, values };
  });
  const pick2 = /* @__PURE__ */ __name((i, v) => {
    for (const s of series) {
      const x = s.values[v]?.[i];
      if (x != null && Number.isFinite(x))
        return { val: x, model: s.model };
    }
    return { val: null, model: null };
  }, "pick");
  const fromModel = /* @__PURE__ */ __name((i, v, m) => m ? series.find((s) => s.model === m).values[v]?.[i] ?? null : null, "fromModel");
  const pModel = [...series].filter((s) => s.values.pressure_msl?.some((x) => x != null)).sort((a, b) => b.values.pressure_msl.filter((x) => x != null).length - a.values.pressure_msl.filter((x) => x != null).length)[0]?.model ?? null;
  const hours = times.map((t, i) => {
    const wind = pick2(i, "wind_speed_10m");
    const pr = pick2(i, "precipitation");
    const perModelWind = {};
    const perModelGust = {};
    const perModelDir = {};
    const winds = [];
    for (const s of series) {
      const w = s.values.wind_speed_10m?.[i] ?? null;
      perModelWind[s.model] = w;
      perModelGust[s.model] = s.values.wind_gusts_10m?.[i] ?? null;
      perModelDir[s.model] = s.values.wind_direction_10m?.[i] ?? null;
      if (w != null)
        winds.push(w);
    }
    const src = wind.model;
    const fromSrc = /* @__PURE__ */ __name((v) => src ? series.find((s) => s.model === src).values[v]?.[i] ?? null : null, "fromSrc");
    return {
      t,
      temperature: pick2(i, "temperature_2m").val,
      apparent: pick2(i, "apparent_temperature").val,
      humidity: pick2(i, "relative_humidity_2m").val,
      precip: pr.val,
      // probability from the same model as the amount when that model provides it
      precipProb: fromModel(i, "precipitation_probability", pr.model) ?? pick2(i, "precipitation_probability").val,
      weatherCode: pick2(i, "weather_code").val,
      cloud: pick2(i, "cloud_cover").val,
      pressure: fromModel(i, "pressure_msl", pModel),
      windSpeed: wind.val,
      windDir: fromSrc("wind_direction_10m"),
      windGust: fromSrc("wind_gusts_10m") ?? pick2(i, "wind_gusts_10m").val,
      source: src,
      windSpread: winds.length >= 2 ? Math.max(...winds) - Math.min(...winds) : null,
      modelsWithData: winds.length,
      perModelWind,
      perModelGust,
      perModelDir
    };
  });
  return { lat: raw.latitude, lng: raw.longitude, elevation: raw.elevation ?? null, times, models: series, hours };
}
var MODELS, HOURLY_VARS, OPEN_METEO_BASE, numArr, RawSchema, PRECEDING, isThunder;
var init_openmeteo = __esm({
  "../src/services/openmeteo.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_lib();
    MODELS = [
      { id: "meteoswiss_icon_ch1", label: "ICON-CH1", res: "~1 km", horizonH: 33 },
      { id: "meteoswiss_icon_ch2", label: "ICON-CH2", res: "~2 km", horizonH: 120 },
      { id: "ecmwf_ifs", label: "ECMWF IFS", res: "~9 km", horizonH: 360 }
    ];
    HOURLY_VARS = [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation",
      "precipitation_probability",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m"
    ];
    OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast";
    __name(buildForecastUrl, "buildForecastUrl");
    numArr = z.array(z.number().nullable());
    RawSchema = z.object({
      latitude: z.number(),
      longitude: z.number(),
      elevation: z.number().optional(),
      hourly_units: z.record(z.string()).optional(),
      hourly: z.object({ time: z.array(z.number()) }).catchall(numArr)
    });
    __name(seriesFor, "seriesFor");
    PRECEDING = /* @__PURE__ */ new Set(["precipitation", "precipitation_probability", "wind_gusts_10m"]);
    __name(parseForecast, "parseForecast");
    isThunder = /* @__PURE__ */ __name((code) => code != null && code >= 95, "isThunder");
  }
});

// ../src/lib/wind.ts
function normalizeDeg(deg) {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}
function circularDiff(a, b) {
  let d = normalizeDeg(a) - normalizeDeg(b);
  if (d > 180)
    d -= 360;
  if (d <= -180)
    d += 360;
  return d;
}
function circularAbsDiff(a, b) {
  return Math.abs(circularDiff(a, b));
}
function gustSafety(gustKmh) {
  if (gustKmh == null)
    return "ok";
  if (gustKmh >= 55)
    return "tehlike";
  if (gustKmh >= 40)
    return "dikkat";
  return "ok";
}
var init_wind = __esm({
  "../src/lib/wind.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    __name(normalizeDeg, "normalizeDeg");
    __name(circularDiff, "circularDiff");
    __name(circularAbsDiff, "circularAbsDiff");
    __name(gustSafety, "gustSafety");
  }
});

// ../src/lib/time.ts
function zurichParts(ms) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}
function build(loc) {
  return {
    time: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    day: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: "short", day: "numeric", month: "short" }),
    long: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    weekday: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: "long" }),
    wshort: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, weekday: "short" }),
    dm: new Intl.DateTimeFormat(loc, { timeZone: TIMEZONE, day: "numeric", month: "short" })
  };
}
function isZurichSummerTime(ms) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, timeZoneName: "short" }).formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName")?.value ?? "";
  return name.includes("+2") || name === "CEST";
}
var partsFmt, LOCALE, fmts;
var init_time = __esm({
  "../src/lib/time.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_location();
    partsFmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    __name(zurichParts, "zurichParts");
    LOCALE = "tr-TR";
    fmts = build(LOCALE);
    __name(build, "build");
    __name(isZurichSummerTime, "isZurichSummerTime");
  }
});

// ../src/fishing/rules.ts
function withinFishingHours(hourLocal, summer) {
  const h = summer ? FISHING_HOURS.summer : FISHING_HOURS.winter;
  return hourLocal >= h.from && hourLocal < h.to;
}
var FISHING_HOURS;
var init_rules = __esm({
  "../src/fishing/rules.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_time();
    FISHING_HOURS = {
      summer: { from: 4, to: 23 },
      winter: { from: 5, to: 22 },
      verified: false,
      note: "Avlanma saatleri eski (2019) kaynaktan; 2026 i\xE7in do\u011Frulanmad\u0131 \u2014 Merkblatt\u2019\u0131 kontrol et."
    };
    __name(withinFishingHours, "withinFishingHours");
  }
});

// ../src/fishing/engine.ts
function waveHeightM(windKmh, gustKmh, fetchM) {
  if (!fetchM || fetchM < 200)
    return 0;
  const u = (windKmh + (gustKmh ?? windKmh)) / 2 / 3.6;
  if (u < 1)
    return 0;
  return 16e-4 * Math.sqrt(9.81 * fetchM / (u * u)) * (u * u) / 9.81;
}
function scoreHour(species, inp) {
  const h = inp.hour;
  const f = [];
  let blocked = false;
  const add = /* @__PURE__ */ __name((key, label, delta, detail, vars) => f.push({ key, label, delta, detail, vars }), "add");
  const lp = zurichParts(h.t);
  const n0 = /* @__PURE__ */ __name((x) => x.toFixed(0), "n0"), n1 = /* @__PURE__ */ __name((x) => x.toFixed(1), "n1");
  if (isThunder(h.weatherCode)) {
    blocked = true;
    add("storm", "fx.safety", -100, "fd.storm");
  }
  const gs = gustSafety(h.windGust);
  if (gs === "tehlike") {
    blocked = true;
    add("gust", "fx.safety", -100, "fd.gustDanger", { v: n0(h.windGust) });
  } else if (gs === "dikkat")
    add("gust", "fx.gust", -12, "fd.gustCare", { v: n0(h.windGust) });
  else if ((h.windGust ?? 0) >= 22)
    add("gust", "fx.gust", -5, "fd.gustFeel", { v: n0(h.windGust) });
  if (!(inp.allowed ? inp.allowed(h.t) && inp.allowed(h.t + 3599e3) : withinFishingHours(lp.hour, isZurichSummerTime(h.t)))) {
    blocked = true;
    add("hours", "fx.hours", -100, "fd.hours");
  }
  const cl = inp.closed?.(h.t);
  if (cl) {
    blocked = true;
    add("closed", "fx.closed", -100, cl === "protected" ? "fd.protected" : "fd.closed");
  }
  const month = Number(lp.date.slice(5, 7));
  const se = SEASON[species];
  const sd = se.d[month - 1];
  add("season", "fx.season", sd, se.spawn.includes(month) ? "fd.spawn" : sd >= 8 ? "fd.season.top" : sd >= 3 ? "fd.season.good" : sd <= -4 ? "fd.season.weak" : "fd.season.mid");
  const w = h.windSpeed;
  if (w == null)
    add("wind", "fx.wind", 0, "fd.wind.none");
  else if (w < 4)
    add("wind", "fx.wind", 8, "fd.wind.calm", { v: n0(w) });
  else if (w <= 10)
    add("wind", "fx.wind", 7, "fd.wind.light", { v: n0(w) });
  else if (w <= 15)
    add("wind", "fx.wind", 2, "fd.wind.light", { v: n0(w) });
  else if (w <= 22)
    add("wind", "fx.wind", -4, "fd.wind.fresh", { v: n0(w) });
  else
    add("wind", "fx.wind", -14, "fd.wind.strong", { v: n0(w) });
  if (inp.spot?.shoreFacing != null && h.windDir != null && w != null && w >= 4) {
    const diff = circularAbsDiff(h.windDir, inp.spot.shoreFacing);
    const fetch2 = inp.spot.fetchFor ? inp.spot.fetchFor(h.windDir) : 0;
    const hs = diff <= 90 ? waveHeightM(w, h.windGust, fetch2) : 0;
    if (hs >= 0.11)
      add("waves", "fx.waves", -12, "fd.waves.high", { cm: n0(hs * 100), km: n1(fetch2 / 1e3) });
    else if (hs >= 0.08)
      add("waves", "fx.waves", -6, "fd.waves", { cm: n0(hs * 100), km: n1(fetch2 / 1e3) });
    if (diff <= 60)
      hs < 0.08 && w <= 12 ? add("onshore", "fx.onshore", species === "hecht" ? 2 : 4, "fd.onshore") : hs >= 0.08 ? null : add("onshore", "fx.onshore", 0, "fd.onshoreNeutral");
    else if (diff >= 120)
      add("onshore", "fx.offshore", -2, "fd.offshore");
    else
      add("onshore", "fx.cross", 1, "fd.cross");
  }
  if (inp.sunrise && inp.sunset) {
    const near = Math.min(Math.abs(h.t - inp.sunrise), Math.abs(h.t - inp.sunset)) / 6e4;
    const night = h.t < inp.sunrise - 30 * 6e4 || h.t > inp.sunset + 30 * 6e4;
    if (near <= 90)
      add("light", "fx.light", species === "zander" ? 16 : 12, "fd.light.twilight");
    else if (night)
      species === "zander" ? add("light", "fx.light", 8, "fd.light.nightZander") : add("light", "fx.light", species === "egli" ? -20 : -15, "fd.light.night");
    else {
      const bright = (h.cloud ?? 50) < 30;
      bright ? add("light", "fx.light", species === "zander" ? -8 : -2, "fd.light.bright") : add("light", "fx.light", 2, "fd.light.soft");
    }
  }
  if (h.pressure != null && inp.prevPressure3h != null) {
    const d3 = h.pressure - inp.prevPressure3h;
    const d24 = inp.prevPressure24h != null ? h.pressure - inp.prevPressure24h : null;
    if (d3 <= -1.5)
      add("pressure", "fx.pressure", 7, "fd.press.falling", { v: n1(d3) });
    else if (d3 >= 2)
      add("pressure", "fx.pressure", -7, "fd.press.rising", { v: n1(d3) });
    else if (d24 != null && d24 >= 6)
      add("pressure", "fx.pressure", -5, "fd.press.post", { v: n0(d24) });
    else if (d24 != null && Math.abs(d24) < 3)
      add("pressure", "fx.pressure", 3, "fd.press.steady");
  }
  if (inp.waterTemp != null) {
    const [lo, hi] = TEMP_PREF[species];
    const t = inp.waterTemp;
    if (t >= lo && t <= hi)
      add("water", "fx.water", 6, "fd.water.ok", { v: n1(t) });
    else
      add("water", "fx.water", t < lo ? -6 : -8, "fd.water.out", { v: n1(t), lo, hi });
    if (inp.waterTrendPerDay != null && Math.abs(inp.waterTrendPerDay) >= 0.3) {
      const falling = inp.waterTrendPerDay < 0;
      add("wtrend", "fx.wtrend", falling && month >= 9 ? species === "egli" ? 2 : 4 : falling ? -2 : 2, falling ? "fd.wtrend.cool" : "fd.wtrend.warm", { v: n1(inp.waterTrendPerDay) });
    }
  } else
    add("water", "fx.water", 0, "fd.water.none");
  if (h.cloud != null && h.cloud >= 70)
    add("cloud", "fx.cloud", species === "hecht" ? 2 : 5, "fd.cloud", { v: n0(h.cloud) });
  const shower = h.weatherCode != null && h.weatherCode >= 80 && h.weatherCode <= 82;
  if (h.precip != null && h.precip >= 0.1) {
    if (h.precip >= 6)
      add("rain", "fx.rain", -18, "fd.rain.heavy", { v: n1(h.precip) });
    else if (h.precip >= 2.5)
      add("rain", "fx.rain", -12, "fd.rain.heavy", { v: n1(h.precip) });
    else if (h.precip >= 1)
      add("rain", "fx.rain", -6, "fd.rain.mod", { v: n1(h.precip) });
    else
      add("rain", "fx.rain", shower ? -2 : 0, "fd.rain.light", { v: n1(h.precip) });
    if (shower)
      add("shower", "fx.rain", -4, "fd.rain.shower");
  } else if ((h.precipProb ?? 0) >= 60)
    add("rain", "fx.rain", -2, "fd.rain.risk", { v: n0(h.precipProb) });
  if (inp.spot) {
    const d = inp.spot.maxDepthNear;
    if (d == null)
      add("depth", "fx.depth", species === "hecht" ? 2 : -2, "fd.depth.none");
    else if (species === "hecht")
      add("depth", "fx.depth", d <= 12 ? 4 : 1, "fd.depth.pike", { v: n0(d) });
    else
      add("depth", "fx.depth", d >= 8 ? 7 : 3, "fd.depth.drop", { v: n0(d) });
  }
  if (inp.extra)
    f.push(inp.extra);
  const CONTEXT = /* @__PURE__ */ new Set(["season", "water", "depth", "cloud", "wtrend"]);
  const ctxPlus = Math.min(10, f.filter((x) => CONTEXT.has(x.key) && x.delta > 0).reduce((a, x) => a + x.delta, 0));
  const rest = f.filter((x) => !(CONTEXT.has(x.key) && x.delta > 0) && x.delta > -100).reduce((a, x) => a + x.delta, 0);
  const raw = 50 + 0.7 * (ctxPlus + rest);
  return { species, t: h.t, score: blocked ? 0 : Math.max(0, Math.min(100, Math.round(raw))), blocked, factors: f };
}
var TEMP_PREF, SEASON;
var init_engine = __esm({
  "../src/fishing/engine.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_openmeteo();
    init_wind();
    init_time();
    init_rules();
    TEMP_PREF = { egli: [10, 22], hecht: [6, 19], zander: [10, 22] };
    SEASON = {
      egli: { d: [-6, -5, 0, 4, 6, 4, 0, 2, 8, 10, 8, -2], spawn: [4, 5] },
      zander: { d: [-6, -6, -4, -2, -4, 2, 3, 4, 8, 10, 8, 0], spawn: [4, 5, 6] },
      hecht: { d: [2, 2, -2, -4, 2, 2, -4, -2, 8, 12, 10, 5], spawn: [3, 4] }
    };
    __name(waveHeightM, "waveHeightM");
    __name(scoreHour, "scoreHour");
  }
});

// ../src/lib/sun.ts
function julianDay(ms) {
  return ms / 864e5 + 24405875e-1;
}
function sunTimes(dayMs, lat, lng) {
  const d = new Date(dayMs);
  const noonUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
  const jd = julianDay(noonUtc);
  const n = jd - 2451545 + 8e-4;
  const Jstar = n - lng / 360;
  const M = (357.5291 + 0.98560028 * Jstar) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 3e-4 * Math.sin(3 * M * rad);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const Jtransit = 2451545 + Jstar + 53e-4 * Math.sin(M * rad) - 69e-4 * Math.sin(2 * lambda * rad);
  const decl = Math.asin(Math.sin(lambda * rad) * Math.sin(23.4397 * rad));
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH > 1 || cosH < -1)
    return { sunrise: null, sunset: null };
  const H = Math.acos(cosH) / rad;
  const toMs = /* @__PURE__ */ __name((j) => (j - 24405875e-1) * 864e5, "toMs");
  return { sunrise: toMs(Jtransit - H / 360), sunset: toMs(Jtransit + H / 360) };
}
var rad;
var init_sun = __esm({
  "../src/lib/sun.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    rad = Math.PI / 180;
    __name(julianDay, "julianDay");
    __name(sunTimes, "sunTimes");
  }
});

// ../src/i18n/tr.ts
var tr;
var init_tr = __esm({
  "../src/i18n/tr.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    tr = {
      // app shell
      "app.updated": "G\xFCncellendi {age}",
      "app.loading": "Y\xFCkleniyor\u2026",
      "app.auto": "otomatik 10 dk",
      "app.newVersion": "Yeni s\xFCr\xFCm haz\u0131r.",
      "app.update": "G\xFCncelle",
      "app.refresh": "Yenile",
      "tab.panel": "Panel",
      "tab.forecast": "Tahmin",
      "tab.fish": "Bal\u0131k",
      "tab.map": "Harita",
      "tab.more": "Kay\u0131t",
      "spot.select": "Nokta se\xE7",
      "spot.fromMap": "Haritadan se\xE7",
      "spot.main": "Halbinsel Au \xB7 \u0130skele",
      "err.section": "Bu b\xF6l\xFCm y\xFCklenemedi",
      "err.retry": "Tekrar dene",
      // time
      "time.now": "az \xF6nce",
      "time.min": "{n} dk \xF6nce",
      "time.hour": "{n} sa \xF6nce",
      "time.day": "{n} g\xFCn \xF6nce",
      "day.today": "Bug\xFCn",
      "day.tomorrow": "Yar\u0131n",
      "slot.sabah": "Sabah",
      "slot.ogle": "\xD6\u011Fle",
      "slot.os": "\xD6\u011Fleden sonra",
      "slot.aksam": "Ak\u015Fam",
      "slot.past": "Ge\xE7ti",
      // data kinds
      "kind.MEASURED": "\xD6l\xE7\xFCm",
      "kind.FORECAST": "Tahmin",
      "kind.MODELLED": "Model",
      "kind.DERIVED": "Hesaplanan",
      "kind.HEURISTIC": "Sezgisel",
      "kind.HISTORICAL": "Ge\xE7mi\u015F",
      "kind.UNAVAILABLE": "Veri yok",
      "src.live": "g\xFCncel",
      "src.cached": "\xF6nbellek",
      "src.error": "hata",
      "src.loading": "y\xFCkleniyor",
      // levels / ratings
      "lvl.iyi": "\u0130yi",
      "lvl.orta": "Orta",
      "lvl.kotu": "K\xF6t\xFC",
      "lvl.yok": "Veri yok",
      "score.veryGood": "\xC7ok iyi",
      "score.good": "\u0130yi",
      "score.ok": "Orta",
      "score.weak": "Zay\u0131f",
      "score.blocked": "Uygun de\u011Fil",
      "dayT.veryGood": "\xC7ok iyi bir g\xFCn",
      "dayT.good": "\u0130yi bir g\xFCn",
      "dayT.ok": "Orta bir g\xFCn",
      "dayT.weak": "Zay\u0131f bir g\xFCn",
      "r.wind.calm": "R\xFCzgars\u0131z",
      "r.wind.light": "Hafif",
      "r.wind.moderate": "Il\u0131ml\u0131",
      "r.wind.fresh": "Sert\xE7e",
      "r.wind.strong": "\xC7ok sert",
      "r.gust.ok": "Rahat",
      "r.gust.care": "Dikkat",
      "r.gust.hard": "Sert",
      "r.gust.danger": "Tehlikeli",
      "r.rain.dry": "Kuru",
      "r.rain.light": "\xC7ok hafif",
      "r.rain.rain": "Ya\u011Fmurlu",
      "r.rain.heavy": "Yo\u011Fun ya\u011Fmur",
      "r.press.falling": "D\xFC\u015F\xFCyor",
      "r.press.steady": "Sabit",
      "r.press.rising": "H\u0131zl\u0131 y\xFCkseliyor",
      "r.side.on": "g\xF6lden k\u0131y\u0131ya",
      "r.side.off": "karadan g\xF6le",
      "r.side.cross": "k\u0131y\u0131ya yandan",
      "r.noData": "Veri yok",
      "dir.variable": "Y\xF6n yok (\xE7ok zay\u0131f)",
      "dir.0": "Kuzeyden",
      "dir.1": "Kuzey-kuzeydo\u011Fudan",
      "dir.2": "Kuzeydo\u011Fudan",
      "dir.3": "Do\u011Fu-kuzeydo\u011Fudan",
      "dir.4": "Do\u011Fudan",
      "dir.5": "Do\u011Fu-g\xFCneydo\u011Fudan",
      "dir.6": "G\xFCneydo\u011Fudan",
      "dir.7": "G\xFCney-g\xFCneydo\u011Fudan",
      "dir.8": "G\xFCneyden",
      "dir.9": "G\xFCney-g\xFCneybat\u0131dan",
      "dir.10": "G\xFCneybat\u0131dan",
      "dir.11": "Bat\u0131-g\xFCneybat\u0131dan",
      "dir.12": "Bat\u0131dan",
      "dir.13": "Bat\u0131-kuzeybat\u0131dan",
      "dir.14": "Kuzeybat\u0131dan",
      "dir.15": "Kuzey-kuzeybat\u0131dan",
      "face.0": "kuzey",
      "face.1": "kuzey-kuzeydo\u011Fu",
      "face.2": "kuzeydo\u011Fu",
      "face.3": "do\u011Fu-kuzeydo\u011Fu",
      "face.4": "do\u011Fu",
      "face.5": "do\u011Fu-g\xFCneydo\u011Fu",
      "face.6": "g\xFCneydo\u011Fu",
      "face.7": "g\xFCney-g\xFCneydo\u011Fu",
      "face.8": "g\xFCney",
      "face.9": "g\xFCney-g\xFCneybat\u0131",
      "face.10": "g\xFCneybat\u0131",
      "face.11": "bat\u0131-g\xFCneybat\u0131",
      "face.12": "bat\u0131",
      "face.13": "bat\u0131-kuzeybat\u0131",
      "face.14": "kuzeybat\u0131",
      "face.15": "kuzey-kuzeybat\u0131",
      // weather
      "wx.clear": "A\xE7\u0131k",
      "wx.partly": "Par\xE7al\u0131 bulutlu",
      "wx.cloud": "Kapal\u0131",
      "wx.fog": "Sis",
      "wx.drizzle": "\xC7isenti",
      "wx.rain": "Ya\u011Fmur",
      "wx.snow": "Kar",
      "wx.showers": "Sa\u011Fanak",
      "wx.snowShowers": "Kar sa\u011Fana\u011F\u0131",
      "wx.storm": "G\xF6k g\xFCr\xFClt\xFCl\xFC f\u0131rt\u0131na",
      "wx.variable": "De\u011Fi\u015Fken",
      "wx.unknown": "Bilinmiyor",
      "q.wind": "R\xFCzgar",
      "q.gust": "Hamle",
      "q.rain": "Ya\u011F\u0131\u015F",
      "q.pressure": "Bas\u0131n\xE7",
      "q.air": "Hava",
      "q.water": "Su",
      "q.waterModel": "Su (model)",
      "q.feels": "hissedilen {v}\xB0",
      "q.cloud": "bulut %{v}",
      "q.time": "Saat",
      "u.kmh": "km/sa",
      // dashboard
      "d.bestHour": "En iyi saat {time} \xB7 {species}",
      "d.legend.good": "\u0130yi",
      "d.legend.ok": "Orta",
      "d.legend.weak": "Zay\u0131f",
      "d.legend.none": "Uygun de\u011Fil / gece",
      "d.wxStrip": "Saatlere g\xF6re hava",
      "d.week": "10 g\xFCn",
      "d.farNote": "Uzak g\xFCn: yaln\u0131zca ECMWF modeline dayan\u0131r, tarih yakla\u015Ft\u0131k\xE7a de\u011Fi\u015Febilir. Veriler her 10 dakikada yenilenir.",
      "d.farTag": "tek model",
      "d.hourly": "Saat dilimleri",
      "d.bestTag": "En iyi g\xFCn",
      "d.statWind": "R\xFCzgar, km/sa",
      "d.statGust": "Hamle, km/sa",
      "d.bySpecies": "T\xFCrlere g\xF6re",
      "d.nowMeasured": "\xD6l\xE7\xFCm {time} ({age}) \xB7 {station} istasyonu, {km} km",
      "d.depth": "\u0130skeleden g\xF6le derinlik",
      "d.sources": "Veri kaynaklar\u0131 ve g\xFCncellik",
      "d.danger": "{time} civar\u0131 {what} bekleniyor.",
      "d.dangerStorm": "g\xF6k g\xFCr\xFClt\xFCl\xFC f\u0131rt\u0131na",
      "d.dangerGust": "tehlikeli hamle ({v} km/sa)",
      "d.best.great": "En iyi {ranges}",
      "d.best.good": "\u0130yi: {ranges}",
      "d.best.none": "Belirgin iyi pencere yok",
      "d.flag.storm": "f\u0131rt\u0131na riski",
      "d.flag.gusty": "sert hamleler",
      "d.flag.rainy": "ya\u011Fmurlu",
      "d.and": " ve ",
      "slot.bestAt": "En iyi: {species}, {time}",
      "slot.rain": "%{p} \xB7 {mm} mm",
      "slot.rainDry": "%{p}",
      // depth profile
      "p.jetty": "\u0130skele",
      "p.lake": "g\xF6l",
      "p.light": "Hafif olta (~30 m at\u0131\u015F): dip yakla\u015F\u0131k {d} m",
      "p.heavy": "A\u011F\u0131r jig (~50 m at\u0131\u015F): dip yakla\u015F\u0131k {d} m",
      "p.shallow": "\u0130lk {m} m s\u0131\u011F \u015Ferit \xF6l\xE7\xFClmemi\u015F (5 m\u2019den s\u0131\u011F).",
      "p.loading": "Derinlik y\xFCkleniyor\u2026",
      "p.none": "Bu nokta i\xE7in derinlik profili yok.",
      // hour sheet
      "h.close": "Kapat",
      "h.why": "{label} \u2014 neden?",
      "h.model": "Model: {m} \xB7 Puan sezgiseldir, av garantisi de\u011Fildir.",
      "h.windIs": "R\xFCzgar {side} esiyor.",
      "h.lastModel": "(son model de\u011Feri)",
      // forecast
      "f.numbers": "Saatlik rakamlar",
      "f.hideNumbers": "Rakamlar\u0131 gizle",
      "f.colorNote": "Renk: ye\u015Fil iyi, sar\u0131 orta, k\u0131rm\u0131z\u0131 k\xF6t\xFC. R\xFCzgar ve hamle km/sa, ya\u011F\u0131\u015F mm/saat. Sat\u0131ra dokun \u2192 o saatin detay\u0131.",
      "f.models": "Hangi model kullan\u0131l\u0131yor?",
      "f.hideModels": "Model bilgisini gizle",
      "f.hours": "{n} saat",
      "f.noData": "veri yok",
      "f.modelsNote": "Her saat i\xE7in en hassas mevcut model kullan\u0131l\u0131r: {list}.",
      // fishing
      "fi.goodHours": "\u0130yi saatler: {ranges}",
      "fi.noGood": "Bu t\xFCr i\xE7in belirgin iyi saat yok.",
      "fi.peak": "zirve {time}",
      "fi.note": "Renkli \xE7ubu\u011Fa dokun \u2192 o saatin a\xE7\u0131klamas\u0131. Puan sezgiseldir. {n} kayd\u0131n var.",
      "fi.learnOn": "Puan art\u0131k senin kay\u0131tlar\u0131na g\xF6re de ayarlan\u0131yor.",
      "fi.learnOff": "20 kay\u0131ttan sonra puan senin avlar\u0131ndan \xF6\u011Frenmeye ba\u015Flar.",
      "fi.mine": "Senin kay\u0131tlar\u0131ndan",
      "fi.insight": "{species}: avlar\u0131n\u0131n \xE7o\u011Fu {wind} km/sa r\xFCzgarda ve {slot} saatlerinde ({n} kay\u0131t).",
      "fi.techniques": "{species} i\xE7in teknikler",
      "hb.early": "sabah erken",
      "hb.morning": "sabah",
      "hb.noon": "\xF6\u011Fle",
      "hb.afternoon": "\xF6\u011Fleden sonra",
      "hb.evening": "ak\u015Fam",
      // engine factors
      "fx.safety": "G\xFCvenlik",
      "fx.gust": "Hamle",
      "fx.hours": "Yasal saat",
      "fx.season": "Mevsim",
      "fx.wind": "R\xFCzgar",
      "fx.onshore": "K\u0131y\u0131ya r\xFCzgar",
      "fx.offshore": "K\u0131y\u0131dan r\xFCzgar",
      "fx.cross": "Yan r\xFCzgar",
      "fx.side": "K\u0131y\u0131 y\xF6n\xFC",
      "fx.waves": "Dalga",
      "fx.light": "I\u015F\u0131k",
      "fx.pressure": "Bas\u0131n\xE7",
      "fx.water": "Su s\u0131cakl\u0131\u011F\u0131",
      "fx.wtrend": "Su e\u011Filimi",
      "fx.cloud": "Bulut",
      "fx.rain": "Ya\u011F\u0131\u015F",
      "fx.depth": "Derinlik",
      "fx.personal": "Senin kay\u0131tlar\u0131n",
      "fx.closed": "Yasak d\xF6nem",
      "fd.closed": "Bu g\xF6lde bu t\xFCr \u015Fu an yasak d\xF6nemde \u2014 tutulursa hemen b\u0131rak\u0131lmal\u0131.",
      "fd.protected": "Bu g\xF6lde bu t\xFCr t\xFCm y\u0131l korumal\u0131.",
      "fd.storm": "G\xF6k g\xFCr\xFClt\xFCs\xFC tahmini \u2014 karbon olta y\u0131ld\u0131r\u0131m \xE7eker, k\u0131y\u0131dan uzak dur.",
      "fd.gustDanger": "Hamle {v} km/sa \u2014 tehlikeli.",
      "fd.gustCare": "Hamle {v} km/sa \u2014 at\u0131\u015F ve kontrol zor.",
      "fd.hours": "Bu g\xF6l i\xE7in yasal bal\u0131k tutma saatleri d\u0131\u015F\u0131nda.",
      "fd.spawn": "Yumurtlama d\xF6nemi olabilir \u2014 bal\u0131\u011F\u0131 yorma, b\u0131rakmay\u0131 d\xFC\u015F\xFCn.",
      "fd.season.top": "Mevsim \xE7ok iyi (sonbahar beslenmesi).",
      "fd.season.good": "Mevsim iyi.",
      "fd.season.weak": "Mevsim zay\u0131f \u2014 bal\u0131k derin ve yava\u015F.",
      "fd.season.mid": "Mevsim orta.",
      "fd.wind.none": "R\xFCzgar verisi yok.",
      "fd.wind.calm": "R\xFCzgars\u0131z ({v} km/sa) \u2014 rahat at\u0131\u015F, dip hissi net.",
      "fd.wind.light": "Hafif r\xFCzgar ({v} km/sa) \u2014 iyi.",
      "fd.wind.fresh": "Sert\xE7e ({v} km/sa) \u2014 hafif yemlerde dip temas\u0131 zorla\u015F\u0131r.",
      "fd.wind.strong": "\xC7ok sert ({v} km/sa) \u2014 kontrol zor.",
      "fd.onshore": "R\xFCzgar g\xF6l taraf\u0131ndan k\u0131y\u0131ya esiyor: yem bal\u0131\u011F\u0131 k\u0131y\u0131ya do\u011Fru itilir.",
      "fd.onshoreStrong": "G\xF6lden k\u0131y\u0131ya sert r\xFCzgar: dalga ve s\u0131\xE7rama, dikkat.",
      "fd.offshore": "R\xFCzgar karadan g\xF6le esiyor: k\u0131y\u0131 suyu durgun.",
      "fd.cross": "Yan r\xFCzgar: hafif s\xFCr\xFCklenme, kontrol edilebilir.",
      "fd.side.unknown": "K\u0131y\u0131 y\xF6n\xFC bilinmiyor veya r\xFCzgar \xE7ok zay\u0131f.",
      "fd.waves": "Tahmini dalga ~{cm} cm (r\xFCzgar g\xF6l \xFCzerinde {km} km yol al\u0131yor) \u2014 hafif tak\u0131mla kontrol zor.",
      "fd.light.twilight": "\u015Eafak / alacakaranl\u0131k \u2014 en aktif zaman.",
      "fd.light.nightZander": "Karanl\u0131k \u2014 Zander avlan\u0131r.",
      "fd.light.night": "Karanl\u0131k \u2014 bu t\xFCr g\xF6zle avlan\u0131r, aktivite d\xFC\u015F\xFCk.",
      "fd.light.bright": "Parlak \xF6\u011Fle g\xFCne\u015Fi \u2014 Zander derine \xE7ekilir.",
      "fd.light.soft": "Kapal\u0131 g\xFCnd\xFCz \u2014 \u0131\u015F\u0131k yumu\u015Fak.",
      "fd.press.falling": "Bas\u0131n\xE7 d\xFC\u015F\xFCyor ({v} hPa / 3 sa) \u2014 cephe \xF6ncesi beslenme.",
      "fd.press.rising": "Bas\u0131n\xE7 h\u0131zl\u0131 y\xFCkseliyor (+{v} hPa / 3 sa) \u2014 cephe sonras\u0131 durgunluk.",
      "fd.press.post": "Son 24 saatte +{v} hPa \u2014 cephe sonras\u0131.",
      "fd.press.steady": "Stabil bas\u0131n\xE7.",
      "fd.water.ok": "{v} \xB0C (model) \u2014 uygun.",
      "fd.water.out": "{v} \xB0C (model) \u2014 tercih aral\u0131\u011F\u0131 {lo}\u2013{hi} \xB0C d\u0131\u015F\u0131nda.",
      "fd.water.none": "Su s\u0131cakl\u0131\u011F\u0131 verisi yok.",
      "fd.wtrend.cool": "Su so\u011Fuyor ({v} \xB0C/g\xFCn).",
      "fd.wtrend.warm": "Su \u0131s\u0131n\u0131yor (+{v} \xB0C/g\xFCn).",
      "fd.cloud": "Kapal\u0131 g\xF6ky\xFCz\xFC (%{v}).",
      "fd.rain.mod": "S\xFCrekli ya\u011Fmur {v} mm/sa \u2014 yem kontrol\xFC ve k\u0131y\u0131da kalmak zorla\u015F\u0131r.",
      "fd.rain.shower": "Sa\u011Fanak: karars\u0131z hava, ani hamleler olabilir.",
      "fd.rain.risk": "Ya\u011F\u0131\u015F olas\u0131l\u0131\u011F\u0131 %{v}.",
      "fd.rain.heavy": "Kuvvetli ya\u011F\u0131\u015F {v} mm/sa \u2014 k\u0131y\u0131dan bal\u0131k tutmak i\xE7in k\xF6t\xFC.",
      "fd.rain.light": "Hafif ya\u011Fmur {v} mm/sa \u2014 \u0131s\u0131r\u0131\u011F\u0131 pek etkilemez.",
      "fd.depth.none": "At\u0131\u015F mesafesinde 5 m\u2019den derin \xF6l\xE7\xFClm\xFC\u015F su yok.",
      "fd.depth.pike": "At\u0131\u015F mesafesinde ~{v} m \u2014 Hecht kenar\u0131 da kullan\u0131r.",
      "fd.depth.drop": "At\u0131\u015F mesafesinde ~{v} m \u2014 drop-off avantaj\u0131.",
      "fd.personal.pos": "Benzer ko\u015Fullarda daha \xF6nce s\u0131k tuttun.",
      "fd.personal.neg": "Bu ko\u015Fullarda kay\u0131tlar\u0131n az.",
      // map
      "m.layerMap": "Harita",
      "m.layerAir": "Uydu",
      "m.layerDepth": "Derinlik (renk + 10 m e\u011Friler)",
      "m.layerHill": "G\xF6l taban\u0131 g\xF6lgeleme",
      "m.picked": "Se\xE7ilen nokta",
      "m.checking": "kanton kontrol ediliyor\u2026",
      "m.namePh": "Nokta ad\u0131 (\xF6r. iskele ucu)",
      "m.save": "Nokta olarak kaydet",
      "m.added": "Eklendi ve se\xE7ildi.",
      "m.spotN": "Nokta {n}",
      "m.saved": "Kay\u0131tl\u0131 noktalar",
      "m.delete": "Sil",
      "m.about": "Derinlik verisi hakk\u0131nda",
      "m.locating": "Konum al\u0131n\u0131yor\u2026",
      "m.noGeo": "Konum desteklenmiyor.",
      "m.geoAcc": "\xB1{m} m do\u011Fruluk (konum cihazda kal\u0131r).",
      "m.geoErr": "Konum al\u0131namad\u0131: {e}",
      "m.main": "Au iskelesi",
      // quick catch
      "qc.button": "Tuttum",
      "qc.saved": "{species} kaydedildi \u2014 foto\u011Fraf ve boyu Kay\u0131t \u203A Ge\xE7mi\u015F\u2019ten ekleyebilirsin.",
      "qc.failed": "Kaydedilemedi: {e}",
      "sp.Egli": "Egli",
      "sp.Zander": "Zander",
      "sp.Hecht": "Hecht",
      "sp.Forelle": "Forelle",
      "sp.Felchen": "Felchen",
      "sp.Seesaibling": "Seesaibling",
      "sp.\xC4sche": "\xC4sche",
      "sp.Di\u011Fer": "Di\u011Fer",
      // more
      "mo.journal": "Kay\u0131tlar",
      "mo.notify": "Bildirim",
      "mo.guide": "De\u011Ferler",
      "mo.rules": "Kurallar",
      "mo.tackle": "Ekipman",
      "mo.reliability": "G\xFCvenilirlik",
      "mo.sources": "Kaynaklar",
      "j.new": "Yeni",
      "j.history": "Ge\xE7mi\u015F",
      "j.stats": "\u0130statistik",
      "j.count": "Adet",
      "j.length": "Boy (cm)",
      "j.weight": "A\u011F\u0131rl\u0131k (g)",
      "j.technique": "Teknik (dropshot, jig\u2026)",
      "j.bait": "Yem / renk / a\u011F\u0131rl\u0131k",
      "j.note": "Not",
      "j.when": "Zaman (bo\u015F = \u015Fimdi)",
      "j.photo": "Foto\u011Fraf ekle",
      "j.save": "Kaydet",
      "j.autoNote": "Hava, r\xFCzgar, bas\u0131n\xE7 ve su s\u0131cakl\u0131\u011F\u0131 o saatin de\u011Ferlerinden otomatik eklenir. Her \u015Fey sadece bu cihazda saklan\u0131r.",
      "j.all": "Hepsi",
      "j.total": "toplam bal\u0131k",
      "j.days": "g\xFCn",
      "j.bySpecies": "T\xFCre g\xF6re",
      "j.byMonth": "Aya g\xF6re",
      "j.biggest": "En b\xFCy\xFCk bal\u0131k",
      "j.biggestLen": "en b\xFCy\xFCk {cm} cm",
      "j.export": "D\u0131\u015Fa aktar (JSON)",
      "j.fish": "{n} bal\u0131k",
      "j.delete": "Sil",
      "j.confirm": "Evet, sil",
      "j.cancel": "Vazge\xE7",
      "j.saveFail": "Kaydedilemedi: {e}",
      "n.title": "Bildirimler",
      "n.homescreen": "iPhone\u2019da bildirim i\xE7in Safari \u2192 Payla\u015F \u2192 Ana Ekrana Ekle, sonra uygulamay\u0131 ana ekrandan a\xE7.",
      "n.unsupported": "Bu cihaz Web Push desteklemiyor (iOS 16.4 veya \xFCst\xFC gerekli).",
      "n.storm": "F\u0131rt\u0131na / tehlikeli hamle uyar\u0131s\u0131 (12 saat \xF6nceden)",
      "n.daily": "Her ak\u015Fam 19:00 \u2014 yar\u0131n\u0131n en iyi saati",
      "n.enable": "Bildirimleri a\xE7",
      "n.test": "Test g\xF6nder",
      "n.disable": "Kapat",
      "n.on": "A\xE7\u0131ld\u0131 \u2713",
      "n.off": "Kapat\u0131ld\u0131.",
      "n.testOk": "Test bildirimi g\xF6nderildi \u2713",
      "n.testFail": "Test ba\u015Far\u0131s\u0131z.",
      "n.note": "Uyar\u0131lar ana nokta Au i\xE7in hesaplan\u0131r. F\u0131rt\u0131na uyar\u0131s\u0131 uygulama kural\u0131d\u0131r, resm\xEE uyar\u0131 de\u011Fildir.",
      "n.denied": "Bildirim izni verilmedi (iPhone Ayarlar \u2192 Bildirimler \u2192 Bisszyt).",
      "n.noDevice": "Bu cihaz/taray\u0131c\u0131 bildirim desteklemiyor.",
      "n.server": "Sunucu kayd\u0131 ba\u015Far\u0131s\u0131z (HTTP {s}).",
      "g.title": "De\u011Ferler ne demek?",
      "g.wind": "R\xFCzgar 0\u201315 km/sa iyi (r\xFCzgars\u0131z dahil): rahat at\u0131\u015F, net dip hissi. 15\u201322 orta, 22 \xFCst\xFC k\xF6t\xFC.",
      "g.gust": "Hamle (ani r\xFCzgar) 30 alt\u0131 rahat, 30\u201340 dikkat, 40 \xFCst\xFC k\xF6t\xFC, 55 \xFCst\xFC tehlikeli.",
      "g.dir": "Y\xF6n = r\xFCzgar\u0131n geldi\u011Fi taraf; ok r\xFCzgar\u0131n gitti\u011Fi y\xF6n\xFC g\xF6sterir. G\xF6lden k\u0131y\u0131ya esen r\xFCzgar yem bal\u0131\u011F\u0131n\u0131 iskeleye iter.",
      "g.rain": "Ya\u011F\u0131\u015F: saatte 0.5 mm alt\u0131 yok say\u0131l\u0131r, 2 mm \xFCst\xFC yo\u011Fun.",
      "g.press": "Bas\u0131n\xE7: sabit veya yava\u015F d\xFC\u015Fen iyi; 3 saatte 2 hPa\u2019dan h\u0131zl\u0131 y\xFCkselen (cephe sonras\u0131) k\xF6t\xFC.",
      "g.ownRules": "Bu s\u0131n\u0131rlar uygulaman\u0131n kendi kurallar\u0131d\u0131r, resm\xEE de\u011Fer de\u011Fildir.",
      "g.water": "Su s\u0131cakl\u0131\u011F\u0131 (t\xFCr tercihi)",
      "g.colors": "Puan renkleri",
      "g.colorsText": "70 ve \xFCst\xFC iyi (80+ \xE7ok iyi) \xB7 55\u201369 orta \xB7 55 alt\u0131 zay\u0131f \xB7 gri: gece, yasak saat veya f\u0131rt\u0131na",
      "g.pressRow": "sabit / d\xFC\u015F\xFCyor",
      "g.pressBad": "h\u0131zl\u0131 y\xFCkseliyor",
      "push.stormTitle": "Au: f\u0131rt\u0131na uyar\u0131s\u0131",
      "push.storm": "{what}, saat {hour}:00 civar\u0131.",
      "push.thunder": "G\xF6k g\xFCr\xFClt\xFCl\xFC f\u0131rt\u0131na",
      "push.gust": "tehlikeli r\xFCzg\xE2r darbeleri ({v} km/sa)",
      "push.dailyTitle": "Yar\u0131n Au",
      "push.daily": "Yar\u0131n en iyi: saat {hour}:00 civar\u0131, {species} \u2014 {label} ({score}).",
      "push.test": "Bildirimler \xE7al\u0131\u015F\u0131yor \u2713",
      "bite.tackleFor": "Tak\u0131m: {species}",
      "bite.title": "Burada ne tutulur?",
      "bite.at": "{time} i\xE7in",
      "bite.rodYours": "Senin oltan: {rod}",
      "bite.rodGeneric": "\xD6nerilen olta: {range} g at\u0131\u015F a\u011F\u0131rl\u0131\u011F\u0131",
      "bite.why": "Neden bu tak\u0131m?",
      "bite.others": "Di\u011Fer t\xFCrler",
      "leg.open": "Serbest",
      "leg.closed": "Yasak d\xF6nem ({from}\u2013{to})",
      "leg.protected": "T\xFCm y\u0131l korumal\u0131",
      "leg.min": "en az {cm} cm",
      "leg.limit": "g\xFCnde {n}",
      "leg.noLimit": "g\xFCnl\xFCk s\u0131n\u0131r yok",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Do\u011Fal renkler (ye\u015Fil, kahve, g\xFCm\xFC\u015F)",
      "adv.c.bright": "Parlak renkler (chartreuse, turuncu, beyaz)",
      "adv.c.dark": "Koyu veya UV renkler (siyah, mor, UV)",
      "adv.s.slow": "\xC7ok yava\u015F \xE7ek, uzun duraklar",
      "adv.s.normal": "Normal tempo, k\u0131sa duraklar",
      "adv.s.fast": "Daha h\u0131zl\u0131 ve canl\u0131 \xE7ek",
      "adv.l.steel": "\xC7elik veya titanyum k\xF6stek (en az 7 kg) \u015Fart",
      "adv.l.fluoroZ": "Fluorokarbon k\xF6stek 0.28\u20130.30 mm",
      "adv.l.fluoroE": "Fluorokarbon k\xF6stek 0.20\u20130.25 mm",
      "adv.r.deep": "At\u0131\u015F mesafesinde ~{d} m derinlik: dibe ula\u015Fmak i\xE7in daha a\u011F\u0131r.",
      "adv.r.wind": "R\xFCzgar {w} km/sa: ip s\xFCr\xFCklenmesine kar\u015F\u0131 daha a\u011F\u0131r.",
      "adv.r.calm": "R\xFCzgars\u0131z: daha hafif ve do\u011Fal sunum.",
      "adv.r.dark": "Karanl\u0131k: koyu siluet suda daha iyi g\xF6r\xFCn\xFCr.",
      "adv.r.lowlight": "Az \u0131\u015F\u0131k veya bulan\u0131k su: parlak renk fark edilir.",
      "adv.r.clear": "Parlak ve berrak: do\u011Fal renk daha az \xFCrk\xFCt\xFCr.",
      "q.leader": "K\xF6stek",
      "q.colour": "Renk",
      "q.speed": "\xC7eki\u015F",
      "q.weight": "A\u011F\u0131rl\u0131k",
      "sg.title": "G\xF6ldeki bal\u0131klar",
      "sg.lake": "G\xF6l",
      "sg.where": "Nerede?",
      "sg.how": "Nas\u0131l tutulur?",
      "sg.bait": "Yem ve tak\u0131m",
      "sg.best": "En iyi zaman",
      "sg.rules": "Z\xFCrichsee kural\u0131",
      "sg.catch": "Amat\xF6r av 2024: Z\xFCrichsee {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Kaynak: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, Jahresbericht 2024.",
      "sg.general": "Bilgiler genel bal\u0131k\xE7\u0131l\u0131k deneyimidir (sezgisel), garanti de\u011Fildir.",
      "sg.photo": "Foto\u011Fraf: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Ayr\u0131nt\u0131",
      "sg.egli.where": "K\u0131y\u0131ya yak\u0131n ta\u015Fl\u0131k, iskele ayaklar\u0131 ve yosun kenarlar\u0131; k\u0131\u015F\u0131n derine (10\u201330 m) \xE7ekilir.",
      "sg.egli.how": "K\xFC\xE7\xFCk jig, dropshot veya k\xFC\xE7\xFCk ka\u015F\u0131k ile dibe yak\u0131n, k\u0131sa z\u0131platmalarla.",
      "sg.egli.bait": "5\u20137 cm shad veya solucan; 5\u201314 g; fluorokarbon k\xF6stek 0.20\u20130.25 mm.",
      "sg.egli.best": "Sonbahar (eyl\xFCl\u2013kas\u0131m), sabah ve ak\u015Fam alacakaranl\u0131\u011F\u0131.",
      "sg.zander.where": "Derin drop-off ve taban kenarlar\u0131, g\xFCnd\xFCz 10\u201325 m; alacakaranl\u0131k ve gece s\u0131\u011Fa \xE7\u0131kar.",
      "sg.zander.how": "A\u011F\u0131r jig ile dipte ad\u0131m ad\u0131m \xE7eki\u015F; vuru\u015F genelde yem d\xFC\u015Ferken gelir.",
      "sg.zander.bait": "10\u201312 cm shad, 14\u201328 g jig kafas\u0131; fluorokarbon k\xF6stek 0.28\u20130.30 mm.",
      "sg.zander.best": "Sonbahar; \u015Fafak, alacakaranl\u0131k ve bulutlu, dalgal\u0131 g\xFCnler.",
      "sg.hecht.where": "Yosun ve sazl\u0131k kenarlar\u0131, iskeleler, s\u0131\u011Fdan derine ge\xE7i\u015F noktalar\u0131.",
      "sg.hecht.how": "Spinner, ka\u015F\u0131k, jerkbait veya b\xFCy\xFCk shad ile de\u011Fi\u015Fken h\u0131zl\u0131 \xE7eki\u015F.",
      "sg.hecht.bait": "10\u201320 cm yemler, 15\u201340 g; \xE7elik veya titanyum k\xF6stek \u015Fart.",
      "sg.hecht.best": "Sonbahar ve k\u0131\u015F ba\u015F\u0131; g\xFCn boyu, \xF6zellikle bulutlu havada.",
      "sg.forelle.where": "A\xE7\u0131k suda yem bal\u0131\u011F\u0131 s\xFCr\xFClerinin yak\u0131n\u0131nda, so\u011Fuk derin katmanlarda; ilkbaharda y\xFCzeye yak\u0131n.",
      "sg.forelle.how": "K\u0131y\u0131dan uzun at\u0131\u015Fla ka\u015F\u0131k veya wobbler; \xE7o\u011Funlukla tekneyle s\xFCr\xFCtme yap\u0131l\u0131r.",
      "sg.forelle.bait": "Ka\u015F\u0131k 10\u201325 g, ince wobbler; fluorokarbon k\xF6stek 0.25\u20130.30 mm.",
      "sg.forelle.best": "\u0130lkbahar (yasak d\xF6nem d\u0131\u015F\u0131nda); serin ve bulutlu g\xFCnler.",
      "sg.felchen.where": "A\xE7\u0131k suda, mevsime g\xF6re 5\u201340 m derinlikte; y\xFCzeyde b\xF6cek tuttu\u011Fu d\xF6nemler olur.",
      "sg.felchen.how": "\xC7o\u011Funlukla tekneden \u201CHegene\u201D (\xE7ok i\u011Fneli nimf tak\u0131m\u0131) ile dikey avlan\u0131r; k\u0131y\u0131dan zordur.",
      "sg.felchen.bait": "K\xFC\xE7\xFCk nimf i\u011Fneler, ince misina 0.12\u20130.16 mm, hassas u\xE7.",
      "sg.felchen.best": "\u0130lkbahar ve yaz; sakin, r\xFCzgars\u0131z g\xFCnler.",
      "sg.seesaibling.where": "So\u011Fuk ve derin su, genelde 20 m\u2019den derin.",
      "sg.seesaibling.how": "Derin dikey avc\u0131l\u0131k veya s\xFCr\xFCtme; k\u0131y\u0131dan nadiren tutulur.",
      "sg.seesaibling.bait": "K\xFC\xE7\xFCk ka\u015F\u0131k, pilker veya nimf; hassas tak\u0131m.",
      "sg.seesaibling.best": "K\u0131\u015F sonu ve ilkbahar (yasak d\xF6nem d\u0131\u015F\u0131nda).",
      "sg.aesche.where": "Ak\u0131nt\u0131l\u0131, temiz ve so\u011Fuk sular; g\xF6lde nadir.",
      "sg.aesche.how": "Z\xFCrichsee\u2019de t\xFCm y\u0131l korumal\u0131 \u2014 tutulursa hemen ve dikkatlice b\u0131rak\u0131lmal\u0131.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Favorilere ekle",
      "fav.remove": "Favorilerden \xE7\u0131kar",
      "fav.title": "Favoriler",
      "fav.here": "Buradas\u0131n",
      "m.nearYou": "Sana en yak\u0131n kay\u0131tl\u0131 nokta: {name} ({d} m)",
      "m.follow": "Konumumu takip et",
      "tab.guide": "Rehber",
      "fi.tabHours": "G\xFCn g\xFCn",
      "leg.unknown": "Bu g\xF6l i\xE7in kural belirtilmemi\u015F",
      "leg.lakeNone": "Bu nokta desteklenen bir g\xF6lde de\u011Fil (Z\xFCrichsee, Obersee, Zugersee).",
      "leg.noteLake": "{lake} kurallar\u0131 ({stand}). Ba\u015Fka g\xF6llerde kurallar farkl\u0131d\u0131r.",
      "leg.limitNA": "g\xFCnl\xFCk s\u0131n\u0131r belgede belirtilmemi\u015F",
      "sp.Tr\xFCsche": "Tr\xFCsche",
      "sp.Rotauge": "Rotauge",
      "sp.Rotfeder": "Rotfeder",
      "sp.Brachsmen": "Brachsmen",
      "sp.Schleie": "Schleie",
      "sp.Karpfen": "Karpfen",
      "sp.Alet": "Alet",
      "sp.Hasel": "Hasel",
      "sp.Laube": "Laube",
      "sp.Kaulbarsch": "Kaulbarsch",
      "sp.Wels": "Wels (yay\u0131n)",
      "sp.Barbe": "Barbe",
      "sp.Sonnenbarsch": "Sonnenbarsch",
      "sg.truesche.where": "Derin, so\u011Fuk dip; k\u0131\u015F\u0131n k\u0131y\u0131ya yakla\u015F\u0131r.",
      "sg.truesche.how": "Gece dip tak\u0131m\u0131yla solucan veya bal\u0131k par\xE7as\u0131.",
      "sg.truesche.best": "K\u0131\u015F (aral\u0131k\u2013\u015Fubat), gece.",
      "sg.rotauge.where": "K\u0131y\u0131ya yak\u0131n, yosun kenar\u0131 ve iskeleler \xE7evresinde s\xFCr\xFCler halinde.",
      "sg.rotauge.how": "\u015Eamand\u0131ra ile k\xFC\xE7\xFCk i\u011Fne, kurt\xE7uk, ekmek veya m\u0131s\u0131r.",
      "sg.rotauge.best": "\u0130lkbahar ve sonbahar, g\xFCn boyu.",
      "sg.rotfeder.where": "S\u0131\u011F, bitkili ve g\xFCne\u015Fli k\u0131y\u0131 b\xF6lgeleri, y\xFCzeye yak\u0131n.",
      "sg.rotfeder.how": "Hafif \u015Famand\u0131rayla y\xFCzeyde ekmek veya kurt\xE7uk.",
      "sg.rotfeder.best": "Yaz, s\u0131cak ve sakin g\xFCnler.",
      "sg.brachsmen.where": "Yumu\u015Fak tabanl\u0131, daha derin d\xFCzl\xFCkler.",
      "sg.brachsmen.how": "Yemleme ile dip (feeder) tak\u0131m\u0131; solucan, kurt\xE7uk, m\u0131s\u0131r.",
      "sg.brachsmen.best": "Yaz sonu ve sonbahar, ak\u015Fam ve gece.",
      "sg.schleie.where": "Sazl\u0131k ve bitkili, \xE7amurlu s\u0131\u011F alanlar.",
      "sg.schleie.how": "Dibe yak\u0131n ayarl\u0131 \u015Famand\u0131ra; solucan veya m\u0131s\u0131r.",
      "sg.schleie.best": "Yaz ba\u015F\u0131, sabah \xE7ok erken.",
      "sg.karpfen.where": "S\u0131\u011F, \u0131s\u0131nan koylar ve bitki kenarlar\u0131.",
      "sg.karpfen.how": "Dip tak\u0131m\u0131 (hair rig), m\u0131s\u0131r veya boilie; sab\u0131rl\u0131 bekleme.",
      "sg.karpfen.best": "May\u0131s\u2013eyl\xFCl, s\u0131cak geceler.",
      "sg.alet.where": "K\u0131y\u0131 yap\u0131lar\u0131, iskeleler ve dere a\u011F\u0131zlar\u0131.",
      "sg.alet.how": "\u015Eamand\u0131ra ile ekmek veya k\xFC\xE7\xFCk spinner.",
      "sg.alet.best": "\u0130lkbahar\u2013sonbahar.",
      "sg.hasel.where": "K\u0131y\u0131ya yak\u0131n, ak\u0131nt\u0131l\u0131 veya dalgal\u0131 k\u0131s\u0131mlar.",
      "sg.hasel.how": "\u0130nce \u015Famand\u0131ra tak\u0131m\u0131, kurt\xE7uk.",
      "sg.hasel.best": "\u0130lkbahar ve sonbahar.",
      "sg.laube.where": "Y\xFCzeye yak\u0131n b\xFCy\xFCk s\xFCr\xFCler, iskele \xE7evresi.",
      "sg.laube.how": "\xC7ok hafif \u015Famand\u0131ra, minik i\u011Fne, kurt\xE7uk; yem bal\u0131\u011F\u0131 i\xE7in de tutulur.",
      "sg.laube.best": "Yaz, g\xFCn boyu.",
      "sg.kaulbarsch.where": "Dip, ta\u015Fl\u0131k ve iskele ayaklar\u0131; Egli ile birlikte.",
      "sg.kaulbarsch.how": "K\xFC\xE7\xFCk dropshot veya \u015Famand\u0131rada solucan.",
      "sg.kaulbarsch.best": "Y\u0131l boyu, \xF6zellikle sonbahar.",
      "sg.wels.where": "Derin \xE7ukurlar, liman ve yap\u0131 \xE7evresi.",
      "sg.wels.how": "A\u011F\u0131r tak\u0131m; canl\u0131 yerine \xF6l\xFC yem bal\u0131\u011F\u0131 veya b\xFCy\xFCk dip yemi; g\xFC\xE7l\xFC misina.",
      "sg.wels.best": "Yaz geceleri.",
      "sg.barbe.where": "Ak\u0131nt\u0131l\u0131, \xE7ak\u0131ll\u0131 dip; daha \xE7ok dere a\u011F\u0131zlar\u0131 (Obersee).",
      "sg.barbe.how": "Dip tak\u0131m\u0131; solucan veya peynir.",
      "sg.barbe.best": "Yaz, ak\u015Fam.",
      "sg.sonnenbarsch.where": "S\u0131\u011F, s\u0131cak ve bitkili k\u0131y\u0131.",
      "sg.sonnenbarsch.how": "K\xFC\xE7\xFCk \u015Famand\u0131ra ve solucan.",
      "sg.sonnenbarsch.best": "Yaz.",
      "sg.present": "Bu g\xF6lde kay\u0131tl\u0131 t\xFCrler",
      "sg.minor": "Avc\u0131l\u0131k i\xE7in \xF6nemsiz di\u011Fer kay\u0131tl\u0131 t\xFCrler: {list}",
      "sg.noRule": "Bu kaynakta t\xFCr i\xE7in ayr\u0131 kural belirtilmemi\u015F",
      "sg.rigs": "Uygun tak\u0131mlar",
      "sg.fish": "Bal\u0131klar",
      "sg.tackle": "Tak\u0131mlar",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Kur\u015Fun kafal\u0131 i\u011Fneye tak\u0131lan silikon bal\u0131k (shad). Dipte z\u0131plat\u0131l\u0131r.",
      "rig.jig.use": "5\u201328 g; Egli i\xE7in k\xFC\xE7\xFCk, Zander/Hecht i\xE7in b\xFCy\xFCk shad.",
      "rig.dropshot.name": "Dropshot",
      "rig.dropshot.what": "Kur\u015Fun en altta, i\u011Fne 20\u201360 cm yukar\u0131da; yem dibin hemen \xFCst\xFCnde titrer.",
      "rig.dropshot.use": "7\u201320 g kur\u015Fun, 5\u201310 cm yumu\u015Fak yem.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Kayan kur\u015Fun, boncuk ve f\u0131rd\xF6nd\xFC; uzun k\xF6stek yemi serbest oynat\u0131r.",
      "rig.carolina.use": "10\u201325 g, k\xF6stek 60\u2013100 cm; sert\xE7e r\xFCzgarda iyi.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Mermi kur\u015Fun yemin hemen \xF6n\xFCnde, i\u011Fne yemin i\xE7inde gizli; tak\u0131lmaz.",
      "rig.texas.use": "7\u201314 g; ta\u015F ve yosun aras\u0131nda.",
      "rig.spinner.name": "Spinner / ka\u015F\u0131k",
      "rig.spinner.what": "D\xF6nen veya sal\u0131nan metal yem; titre\u015Fim ve par\u0131lt\u0131yla \xE7eker.",
      "rig.spinner.use": "5\u201330 g; d\xFCzg\xFCn veya duraklamal\u0131 \xE7eki\u015F.",
      "rig.wobbler.name": "Wobbler / jerkbait",
      "rig.wobbler.what": "Sert g\xF6vdeli, y\xFCzen veya batan bal\u0131k taklidi; dil derinli\u011Fi belirler.",
      "rig.wobbler.use": "7\u201315 cm; Hecht i\xE7in \xE7elik k\xF6stek.",
      "rig.pose.name": "\u015Eamand\u0131ra (Pose)",
      "rig.pose.what": "\u015Eamand\u0131ra yemi istenen derinlikte tutar; vuru\u015Fu g\xF6sterir.",
      "rig.pose.use": "\u0130nce misina, k\xFC\xE7\xFCk i\u011Fne; kurt\xE7uk, solucan, ekmek, m\u0131s\u0131r.",
      "rig.grund.name": "Dip tak\u0131m\u0131 (Grund/Feeder)",
      "rig.grund.what": "Kur\u015Fun veya yem sepeti dipte durur, yem dipte bekler.",
      "rig.grund.use": "Brachsmen, Karpfen, Tr\xFCsche, Barbe; yemleme ile.",
      "rig.hegene.name": "Hegene",
      "rig.hegene.what": "Tek misinada birka\xE7 k\xFC\xE7\xFCk nimf i\u011Fne; dikey olarak yava\u015F\xE7a oynat\u0131l\u0131r.",
      "rig.hegene.use": "Felchen ve Seesaibling; \xE7o\u011Funlukla tekneden.",
      "rig.koederfisch.name": "Yem bal\u0131\u011F\u0131",
      "rig.koederfisch.what": "\xD6l\xFC yem bal\u0131\u011F\u0131 \u015Famand\u0131ra veya dip tak\u0131m\u0131nda; avc\u0131 bal\u0131klar i\xE7in.",
      "rig.koederfisch.use": "Hecht, Zander, Wels; \xE7elik k\xF6stek (Hecht).",
      "tg.label": "Hedef bal\u0131k",
      "tg.all": "T\xFCm\xFC",
      "why.title": "Neden?",
      "why.best": "{species} i\xE7in en iyi saat {time}: ",
      "why.minus": "Eksi y\xF6nde: ",
      "pot.go": "Bu noktaya ge\xE7",
      "pot.calc": "Hesaplan\u0131yor\u2026",
      "rng.wind": "iyi 0\u201315",
      "rng.gust": "iyi < 30",
      "rng.rain": "iyi < 0.5 mm/sa",
      "rng.water": "iyi {lo}\u2013{hi} \xB0C",
      "jr.quick": "H\u0131zl\u0131 kay\u0131t",
      "jr.quickHint": "T\xFCre dokun \u2014 saat, yer ve hava otomatik kaydedilir.",
      "jr.edit": "D\xFCzenle",
      "jr.save": "De\u011Fi\u015Fiklikleri kaydet",
      "jr.added": "{species} kaydedildi.",
      "jr.details": "Ayr\u0131nt\u0131 ekle",
      "jr.rod": "Olta",
      "jr.rodNone": "Se\xE7ilmedi",
      "jr.myRods": "Tak\u0131mlar\u0131m",
      "jr.rodAdd": "Tak\u0131m ekle",
      "jr.rodName": "Ad (\xF6r. Spin 2.40 m 10\u201330 g)",
      "jr.rodHint": "\u0130ste\u011Fe ba\u011Fl\u0131: tak\u0131mlar\u0131n\u0131 eklersen hangi oltayla ne tuttu\u011Funu g\xF6r\xFCrs\xFCn.",
      "jr.photoRemove": "Foto\u011Fraf\u0131 kald\u0131r",
      "jr.empty": "Hen\xFCz kay\u0131t yok. Yukar\u0131dan t\xFCre dokunarak ilk bal\u0131\u011F\u0131n\u0131 kaydet.",
      "jr.byRod": "Oltaya g\xF6re",
      "hl.ok": "Veri kontrol\xFC: {n} kontrol\xFCn hepsi ge\xE7ti",
      "hl.warn": "Veri kontrol\xFC: {n} uyar\u0131 \u2014 ilgili de\u011Ferler dikkatle kullan\u0131lmal\u0131",
      "hl.what": "Her veri geli\u015Finde de\u011Ferler makul aral\u0131k, g\xFCncellik ve tahmin\u2013\xF6l\xE7\xFCm uyumu a\xE7\u0131s\u0131ndan kontrol edilir; ge\xE7ersiz de\u011Ferler at\u0131l\u0131r. Sunucu ayn\u0131 kontrol\xFC saatte bir yapar.",
      "hl.device": "Bu cihazdaki kontroller",
      "hl.server": "Sunucu kontrol\xFC",
      "hl.serverNA": "Sunucu kontrol\xFC hen\xFCz yok.",
      "hl.title": "Veri kontrol\xFC",
      "fd.gustFeel": "Hamle {v} km/sa \u2014 hafif yemde misina b\xFCk\xFCl\xFCr, vuru\u015F zor hissedilir.",
      "fd.waves.high": "Tahmini dalga ~{cm} cm ({km} km a\xE7\u0131k su) \u2014 k\u0131y\u0131dan hafif tak\u0131mla bal\u0131k\xE7\u0131l\u0131k zor.",
      "fd.onshoreNeutral": "R\xFCzgar k\u0131y\u0131ya esiyor; dalga artt\u0131k\xE7a avantaj kaybolur.",
      "jr.blank": "Bug\xFCn bal\u0131k tutmad\u0131m",
      "jr.blankHours": "Ka\xE7 saat?",
      "jr.blankSaved": "Bo\u015F seans kaydedildi ({h} sa).",
      "jr.blankWhy": "Bo\u015F g\xFCnleri de kaydet: uygulama hangi ko\u015Fullar\u0131n i\u015Fe yaramad\u0131\u011F\u0131n\u0131 da \xF6\u011Frenir.",
      "jr.official": "Bu g\xFCnl\xFCk yaln\u0131zca bu cihazda tutulur ve kantonun resm\xEE fang istatisti\u011Finin yerine ge\xE7mez. Kanton istiyorsa fang\u0131n\u0131 ayr\u0131ca resm\xEE yoldan bildir.",
      "jr.officialApp": "Kantonun resm\xEE uygulamas\u0131",
      "jr.noFish": "Bal\u0131k yok",
      "jr.hours": "{h} sa",
      "m.layerOsm": "\u0130skele ve bal\u0131k noktalar\u0131 (OSM)",
      "m.osmFishing": "Bal\u0131k noktas\u0131 (OSM)",
      "m.osmPier": "\u0130skele (OSM)",
      "m.outsideCH": "Bu nokta \u0130svi\xE7re d\u0131\u015F\u0131nda g\xF6r\xFCn\xFCyor.",
      "m.autoName": "{lake} k\u0131y\u0131s\u0131",
      "m.geoDenied": 'Konum izni verilmedi. iPhone: Ayarlar \u203A Gizlilik \u203A Konum Servisleri \u203A Safari \u203A "Uygulamay\u0131 Kullan\u0131rken".',
      "m.searchPh": "Yer veya g\xF6l ara (\xF6r. Spiez, Thunersee)",
      "m.noResult": "Sonu\xE7 bulunamad\u0131.",
      "m.canton": "Kanton {c}",
      "m.depthHere": "derinlik (swissBATHY3D)",
      "m.noDepthHere": "bu noktada \xF6l\xE7\xFCm yok (kara veya 5 m'den s\u0131\u011F)",
      "m.onWater": "Bu nokta g\xF6l \xFCzerinde, k\u0131y\u0131dan {m} m uzakta. Kaydedince en yak\u0131n k\u0131y\u0131ya ta\u015F\u0131n\u0131r.",
      "m.addedSnapped": "Eklendi ve se\xE7ildi. Nokta en yak\u0131n k\u0131y\u0131ya ta\u015F\u0131nd\u0131 ({m} m).",
      "m.noDepthShort": "derinlik haritas\u0131 yok",
      "m.resolving": "Bu nokta i\xE7in veri kaynaklar\u0131 kontrol ediliyor\u2026",
      "m.notLake": "Bu nokta bir g\xF6l\xFCn 600 m yak\u0131n\u0131nda de\u011Fil. Hava tahmini \xE7al\u0131\u015F\u0131r; su, derinlik ve kurallar bu nokta i\xE7in yok (nehirler hen\xFCz desteklenmiyor).",
      "m.hintCH": "Haritaya dokun, yer ara veya konumunu bul. \u0130svi\xE7re'nin her yerinde nokta kaydedebilirsin; her nokta i\xE7in hangi verinin mevcut oldu\u011Fu g\xF6sterilir.",
      "m.aboutCH": "G\xF6l s\u0131n\u0131rlar\u0131: BAFU/swisstopo VECTOR25. Derinlik: swisstopo swissBATHY3D (\xF6l\xE7\xFClm\xFC\u015F 22 g\xF6l, sadece ~5 m'den derin). Su s\u0131cakl\u0131\u011F\u0131: Eawag Alplakes (3D veya 1D model). Seviye: BAFU. R\xFCzgar \xF6l\xE7\xFCm\xFC: en yak\u0131n MeteoSchweiz istasyonu.",
      "m.osmNote": "Turuncu noktalar OpenStreetMap topluluk verisidir (iskele, bal\u0131k noktas\u0131). Eri\u015Fim ve bal\u0131k tutma izni do\u011Frulanmam\u0131\u015Ft\u0131r \u2014 gitmeden kontrol et.",
      "rg.lake": "G\xF6l",
      "rg.max": "en derin {m} m",
      "rg.noLake": "Yak\u0131nda g\xF6l yok",
      "rg.forecast": "Hava tahmini",
      "rg.forecastV": "MeteoSchweiz ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "R\xFCzgar \xF6l\xE7\xFCm\xFC",
      "rg.windV": "{name} istasyonu \xB7 {km} km",
      "rg.windNone": "30 km i\xE7inde istasyon yok \u2014 sadece tahmin",
      "rg.water": "Su s\u0131cakl\u0131\u011F\u0131",
      "rg.water3d": "Eawag 3D model (noktaya \xF6zel)",
      "rg.water1d": "Eawag 1D model (g\xF6l ortalamas\u0131)",
      "rg.waterNone": "Bu g\xF6l i\xE7in model yok",
      "rg.level": "Su seviyesi",
      "rg.levelV": "BAFU \xF6l\xE7\xFCm\xFC \xB7 {name}",
      "rg.levelNominal": "\xD6l\xE7\xFCm yok \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Derinlik haritas\u0131",
      "rg.depthYes": "swissBATHY3D var",
      "rg.depthNo": "Bu nokta i\xE7in \xF6l\xE7\xFClm\xFC\u015F derinlik yok",
      "rg.shore": "K\u0131y\u0131 y\xF6n\xFC",
      "rg.shoreV": "g\xF6le bak\u0131\u015F {deg}\xB0 (g\xF6l s\u0131n\u0131r\u0131ndan)",
      "rg.rules": "Bal\u0131k\xE7\u0131l\u0131k kurallar\u0131",
      "rg.rulesYes": "Kaynaktan do\u011Fruland\u0131 ({stand})",
      "rg.rulesNo": "Uygulamada hen\xFCz do\u011Frulanmad\u0131 \u2014 kanton kurallar\u0131na bak",
      "bs.title": "Bu g\xF6lde en iyi k\u0131y\u0131 noktalar\u0131",
      "bs.pier": "\u0130skele",
      "bs.shore": "{lake} k\u0131y\u0131s\u0131",
      "bs.shoreShort": "K\u0131y\u0131",
      "bs.depth": "at\u0131\u015Fta {d} m",
      "bs.faces": "g\xF6le bak\u0131\u015F {dir}",
      "bs.none": "Bu saat i\xE7in uygun k\u0131y\u0131 noktas\u0131 hesaplanamad\u0131.",
      "bs.note": "Se\xE7ili saat i\xE7in hesapland\u0131: g\xF6l s\u0131n\u0131r\u0131ndan k\u0131y\u0131 y\xF6n\xFC ve r\xFCzgar\u0131n g\xF6l \xFCzerinde ald\u0131\u011F\u0131 yol (dalga), varsa swissBATHY3D derinli\u011Fi, hava tahmini. \u0130skeleler OpenStreetMap verisidir. Eri\u015Fim, \xF6zel arazi, koruma alan\u0131 ve iskelede bal\u0131k tutma izni do\u011Frulanmad\u0131 \u2014 gitmeden kontrol et.",
      "cp.0": "Kuzey",
      "cp.1": "Kuzeydo\u011Fu",
      "cp.2": "Do\u011Fu",
      "cp.3": "G\xFCneydo\u011Fu",
      "cp.4": "G\xFCney",
      "cp.5": "G\xFCneybat\u0131",
      "cp.6": "Bat\u0131",
      "cp.7": "Kuzeybat\u0131",
      "lr.conflict": "Kaynaklar \xE7eli\u015Fiyor",
      "lr.closedNow": "\u015Eu an yasak d\xF6nem",
      "lr.noMin": "boy s\u0131n\u0131r\u0131 yok",
      "lr.noClosed": "yasak d\xF6nem yok",
      "lr.perDay": "g\xFCnde {n}",
      "lr.noLimit": "g\xFCnl\xFCk s\u0131n\u0131r yok",
      "lr.source": "Resmi kaynak",
      "lr.notes": "Kaynak notlar\u0131 (orijinal metin)",
      "lr.notesHint": "Resm\xEE metinden al\u0131nt\u0131lar ve ara\u015Ft\u0131rma notlar\u0131; \xE7o\u011Fu Almanca/\u0130ngilizce, \xE7evrilmedi.",
      "lr.hAny": "Kaynakta saat s\u0131n\u0131r\u0131 yok",
      "lr.hWindow": "Yaz saati {s1}\u2013{s2} \xB7 K\u0131\u015F saati {w1}\u2013{w2} aras\u0131 serbest",
      "lr.hSun": "G\xFCn do\u011Fumundan {b} dk \xF6nce \u2013 g\xFCn bat\u0131m\u0131ndan {a} dk sonraya kadar",
      "lr.hSun0": "G\xFCn do\u011Fumundan g\xFCn bat\u0131m\u0131na kadar",
      "lr.hBan": "{f}\u2013{to}: {a}\u2013{b} aras\u0131 yasak",
      "lr.hBanAll": "T\xFCm y\u0131l {a}\u2013{b} aras\u0131 yasak",
      "lr.hours": "Saatler",
      "lr.hoursNA": "Kaynakta bu g\xF6l i\xE7in saat kural\u0131 bulunamad\u0131.",
      "lr.hoursApp": 'uygulama bu saatleri "uygun de\u011Fil" olarak i\u015Faretler',
      "lr.free": "Patentsiz k\u0131y\u0131",
      "lr.freeYes": "Serbest (\u015Fartlarla)",
      "lr.freeNo": "Patent gerekli",
      "lr.freeNA": "Do\u011Frulanmad\u0131",
      "lr.patent": "Patent",
      "lr.buy": "Resmi sat\u0131\u015F sayfas\u0131",
      "lr.sanaYes": "Gerekli",
      "lr.sanaNo": "Gerekmez",
      "lr.sanaNA": "Patent t\xFCr\xFCne ba\u011Fl\u0131 / do\u011Frulanmad\u0131",
      "lr.gear": "Tak\u0131m kurallar\u0131",
      "lr.open": "A\xE7\u0131k noktalar ({n})",
      "lr.sources": "Kaynaklar ({n})",
      "lr.disclaimer": "De\u011Ferler resmi metinlerden al\u0131nm\u0131\u015F ve kayna\u011F\u0131yla g\xF6sterilmi\u015Ftir (ara\u015Ft\u0131rma: 04.11.2026). Ba\u011Flay\u0131c\u0131 olan her zaman kantonun g\xFCncel metnidir; koruma ve yasak b\xF6lgeleri (haritalar) burada yok.",
      "lr.notInApp": "{lake} i\xE7in kurallar uygulamada hen\xFCz do\u011Frulanmad\u0131. Bal\u0131k tutmadan \xF6nce kantonun bal\u0131k\xE7\u0131l\u0131k sayfas\u0131na bak.",
      "lr.noLakeHere": "Se\xE7ili nokta bir g\xF6lde de\u011Fil.",
      "lr.federal": "Federal temel kurallar (t\xFCm \u0130svi\xE7re)",
      "lr.federalText": "Federal VBGF: Aal ve Nase tutulamaz. Y\u0131ll\u0131k patentte SaNa (Sachkunde-Nachweis) zorunlu. Canl\u0131 yem bal\u0131\u011F\u0131 sadece kantonun izin verdi\u011Fi yerde; dikenli (Widerhaken) i\u011Fne sadece SaNa sahipleri i\xE7in ve kanton izin veriyorsa. Asgari boylar: Forelle 35 cm (800 m alt\u0131ndaki b\xFCy\xFCk g\xF6llerde, di\u011Fer yerlerde 22), Seesaibling 22, Felchen 25, \xC4sche 28 cm \u2014 kantonlar daha s\u0131k\u0131 kural koyabilir.",
      "leg.lakeNoneCH": "Bu nokta i\xE7in uygulamada do\u011Frulanm\u0131\u015F kural yok \u2014 kantonun bal\u0131k\xE7\u0131l\u0131k kurallar\u0131na bak.",
      "sg.presentSrc": "Bu g\xF6lde belgelenen t\xFCrler ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Bu g\xF6l i\xE7in t\xFCr listesi do\u011Frulanmad\u0131. G\xF6sterilen t\xFCrler, kanton kurallar\u0131nda ad\u0131 ge\xE7en t\xFCrlerdir \u2014 g\xF6lde ger\xE7ekten var olduklar\u0131 anlam\u0131na gelmez.",
      "sg.notCaught": "ankette yakalanmad\u0131",
      "sg.rulesFrom": "Kurallar: {lake} ({stand}). Ayr\u0131nt\u0131 ve kaynaklar: {path}.",
      "w.title": "Bal\u0131\u011F\u0131n ne zaman vuraca\u011F\u0131n\u0131 bil.",
      "w.lead": "\u0130svi\xE7re'deki g\xF6l k\u0131y\u0131n i\xE7in saat saat de\u011Ferlendirme \u2014 resmi verilerle, kayna\u011F\u0131yla.",
      "w.b1": "Saat dilimleri: r\xFCzgar, hamle, dalga, ya\u011F\u0131\u015F, \u0131\u015F\u0131k ve bas\u0131n\xE7 birlikte de\u011Ferlendirilir",
      "w.b2": "\xD6l\xE7\xFCm: en yak\u0131n MeteoSchweiz istasyonu, BAFU g\xF6l seviyesi, Eawag su s\u0131cakl\u0131\u011F\u0131",
      "w.b3": "Derinlik haritas\u0131 (swissBATHY3D) ve g\xF6ldeki en iyi k\u0131y\u0131 noktalar\u0131",
      "w.b4": "36 g\xF6l i\xE7in resmi kaynakl\u0131 kurallar; do\u011Frulanmayan her \u015Fey a\xE7\u0131k\xE7a i\u015Faretli",
      "w.gps": "Konumumu kullan",
      "w.map": "Haritadan veya isimle se\xE7",
      "w.skip": "\xD6rnek nokta ile devam et (Au, Z\xFCrichsee)",
      "w.noLakeNear": "Yak\u0131n\u0131nda (600 m) g\xF6l bulunamad\u0131. Haritadan bir g\xF6l k\u0131y\u0131s\u0131 se\xE7.",
      "w.honest": "Bal\u0131k aktivitesi puan\u0131 bir tahmindir; garanti de\u011Fildir. Ba\u011Flay\u0131c\u0131 kurallar her zaman kantonun g\xFCncel metnidir.",
      "d.noteNoLake": "Bu nokta bir g\xF6l k\u0131y\u0131s\u0131nda de\u011Fil: sadece hava tahmini ge\xE7erli.",
      "d.noteNoRules": "{lake}: kurallar ve t\xFCr listesi uygulamada do\u011Frulanmad\u0131. Puan hava ve k\u0131y\u0131 y\xF6n\xFCne dayan\u0131r; t\xFCrler Egli/Hecht varsay\u0131m\u0131d\u0131r.",
      "d.noteNoSpecies": "{lake}: resm\xEE metinde t\xFCrlere \xF6zel kural yok ve t\xFCr listesi do\u011Frulanmad\u0131. Puan Egli/Hecht varsay\u0131m\u0131yla hesaplan\u0131yor.",
      "d.noteSpecies": "Bu g\xF6l i\xE7in t\xFCr listesi ankete dayanm\u0131yor (kanton kurallar\u0131ndaki t\xFCrler g\xF6steriliyor).",
      "d.dayOver": "Bug\xFCn i\xE7in uygun saat kalmad\u0131",
      "d.dayClosed": "Bu g\xFCn uygun saat yok",
      "dayT.window": "K\u0131sa bir iyi pencere",
      "rng.rainMax": "en \xE7ok {max} mm/sa",
      "lr.oldText": "Not: Bulunan en g\xFCncel resmi metin {stand} tarihli (2024 \xF6ncesi). Daha yeni bir s\xFCr\xFCm olabilir \u2014 kantondan teyit et.",
      "set.theme": "Tema",
      "th.alpine": "Alp Sabah\u0131",
      "th.lagoon": "Turkuaz G\xF6l",
      "th.sunset": "G\xFCn Bat\u0131m\u0131",
      "th.glacier": "Buzul",
      "th.classic": "Klasik",
      "set.title": "Ayarlar",
      "nav.go": "Yol tarifi",
      "tr.title": "Bas\u0131n\xE7 ve r\xFCzgar \xB7 3 g\xFCn",
      "tr.hint": "De\u011Ferleri g\xF6rmek i\xE7in grafi\u011Fe dokun veya parma\u011F\u0131n\u0131 kayd\u0131r.",
      "set.lang": "Dil",
      "rules.protected": "Korumal\u0131",
      "t.length": "Boy",
      "t.cast": "At\u0131\u015F a\u011F\u0131rl\u0131\u011F\u0131",
      "t.suits": "Uygun: {list}",
      "t.note": "At\u0131\u015F aral\u0131\u011F\u0131n\u0131n \xFCst s\u0131n\u0131r\u0131n\u0131 a\u015Fma; Hecht i\xE7in mutlaka \xE7elik tel k\xF6stek.",
      "v.title": "Tahmin do\u011Frulama (W\xE4denswil \xF6l\xE7\xFCm\xFCne kar\u015F\u0131)",
      "v.loading": "Y\xFCkleniyor\u2026",
      "v.err": "Do\u011Frulama verisi al\u0131namad\u0131: {e}",
      "v.empty": "Hen\xFCz yeterli veri yok ({s} tahmin, {o} \xF6l\xE7\xFCm). Kay\u0131tlar saatlik birikiyor.",
      "v.model": "Model",
      "v.lead": "S\xFCre",
      "v.mae": "Ort. hata",
      "v.bias": "Sapma",
      "v.dir": "Y\xF6n hatas\u0131",
      "v.note": "Hata = tahmin \u2212 \xF6l\xE7\xFCm (km/sa). Y\xF6n hatas\u0131 dairesel; 3.6 km/sa alt\u0131 saatler hari\xE7. Kara istasyonu liman\u0131 birebir temsil etmez.",
      "lead.0": "0\u20136 sa",
      "lead.1": "6\u201312 sa",
      "lead.2": "12\u201324 sa",
      "lead.3": "24\u201348 sa",
      "lead.4": "48+ sa",
      "s.title": "Veri kaynaklar\u0131",
      "s.labels": "Her de\u011Fer kayna\u011F\u0131yla etiketlenir: \xD6l\xE7\xFCm \xB7 Tahmin \xB7 Model \xB7 Hesaplanan \xB7 Sezgisel \xB7 Ge\xE7mi\u015F \xB7 Veri yok. Eksik veri uydurulmaz.",
      "s.version": "S\xFCr\xFCm {v} \xB7 derleme {d}",
      "moon.0": "Yeni ay",
      "moon.1": "Hilal (b\xFCy\xFCyen)",
      "moon.2": "\u0130lk d\xF6rd\xFCn",
      "moon.3": "\u015Ei\u015Fkin ay (b\xFCy\xFCyen)",
      "moon.4": "Dolunay",
      "moon.5": "\u015Ei\u015Fkin ay (k\xFC\xE7\xFClen)",
      "moon.6": "Son d\xF6rd\xFCn",
      "moon.7": "Hilal (k\xFC\xE7\xFClen)",
      "rod.bigl": "40T Toray karbon \xB7 2000 makara, 6 kg drag, 5+1 rulman \xB7 8 \xF6rg\xFC 0.14 mm ip",
      "rod.wxm": "30T + 24T karbon, moderate fast \xB7 10 Seaguide halka \xB7 4000 makara, 9 kg drag, 5.2:1",
      "rod.biglFor": "Egli jig, dropshot, Carolina, Texas, hafif Zander jig",
      "rod.wxmFor": "A\u011F\u0131r jig, Zander, Hecht yemleri (\xE7elik k\xF6stekle)",
      "ta.title": "Hedef: {species}",
      "ta.compare": "Bug\xFCn hangi bal\u0131\u011Fa gitmeli?",
      "ta.compareNote": "Dokun \u2192 o bal\u0131k i\xE7in ayr\u0131nt\u0131l\u0131 analiz. Puan sezgiseldir.",
      "ta.noWindow": "belirgin iyi saat yok",
      "ta.verdict": "De\u011Ferlendirme",
      "ta.peak": "en iyi {time} ({s})",
      "ta.when": "\u0130yi saatler",
      "ta.depth": "Derinlik",
      "ta.depthV": "bu mevsimde g\xFCnd\xFCz genelde {a}\u2013{b} m, alacakaranl\u0131kta {c}\u2013{d} m",
      "ta.reachOk": "bu noktadan at\u0131\u015Fta ~{d} m ula\u015F\u0131l\u0131yor",
      "ta.reachNo": "bu noktadan at\u0131\u015Fta sadece ~{d} m \u2014 daha derin k\u0131y\u0131/iskele se\xE7",
      "ta.reachNA": "bu noktan\u0131n derinli\u011Fi \xF6l\xE7\xFClmemi\u015F",
      "ta.waterIn": "uygun aral\u0131kta ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "tercih aral\u0131\u011F\u0131n\u0131n alt\u0131nda ({lo}\u2013{hi} \xB0C) \u2014 yava\u015F \xE7ek",
      "ta.waterWarm": "tercih aral\u0131\u011F\u0131n\u0131n \xFCst\xFCnde ({lo}\u2013{hi} \xB0C) \u2014 derine in",
      "ta.legal": "Kural",
      "ta.note": "Derinlik ve s\u0131cakl\u0131k aral\u0131klar\u0131 genel bal\u0131k\xE7\u0131l\u0131k deneyimidir (sezgisel), bu g\xF6l i\xE7in \xF6l\xE7\xFClm\xFC\u015F de\u011Fildir.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "5\u20137 cm shad, jig kafas\u0131 5\u201312 g, kanca #2\u20131/0",
      "techR.e-jig": "Dibe d\xFC\u015F\xFCr, 1\u20132 k\u0131sa z\u0131platma, tekrar dibe; vuru\u015F \xE7o\u011Fu zaman d\xFC\u015F\xFC\u015Fte gelir.",
      "techW.e-jig": "Her mevsim temel y\xF6ntem; ta\u015F, basamak ve dik kenarlarda.",
      "tech.e-dropshot": "Dropshot",
      "techS.e-dropshot": "Kur\u015Fun 7\u201314 g en altta, kanca #4\u2013#1 kur\u015Funun 20\u201350 cm \xFCst\xFCnde, 5\u20138 cm ince yem",
      "techR.e-dropshot": "Kur\u015Fun dipte kals\u0131n; yemi yerinde titret, birka\xE7 cm s\xFCr\xFCkle, uzun bekle.",
      "techW.e-dropshot": "So\u011Fuk suda ve derin, sakin noktalarda; k\u0131\u015F Egli'si i\xE7in en iyi se\xE7eneklerden.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "10\u201320 g kayan kur\u015Fun + boncuk + f\u0131rd\xF6nd\xFC, 60\u2013100 cm fluorokarbon k\xF6stek, 5\u20137 cm yem",
      "techR.e-carolina": "Dipte yava\u015F\xE7a s\xFCr\xFCkle, ara ara durakla; yem kur\u015Funun arkas\u0131nda s\xFCz\xFCl\xFCr.",
      "techW.e-carolina": "R\xFCzgarda ve geni\u015F d\xFCz dipte arama i\xE7in.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "7\u201314 g mermi kur\u015Fun, offset kanca, kanca yemin i\xE7inde gizli (tak\u0131lmaz)",
      "techR.e-texas": "Ta\u015F ve yosun aras\u0131nda k\u0131sa z\u0131plat, engellerin \xFCst\xFCnden ge\xE7ir.",
      "techW.e-texas": "Yaz ve sonbahar, yosunlu ve ta\u015Fl\u0131 s\u0131\u011F kesimler.",
      "tech.e-spinner": "Spinner / k\xFC\xE7\xFCk ka\u015F\u0131k",
      "techS.e-spinner": "Spinner boy 1\u20133 veya 5\u201312 g ka\u015F\u0131k",
      "techR.e-spinner": "D\xFCzg\xFCn \xE7ek, ara ara h\u0131z de\u011Fi\u015Ftir; kanat d\xF6nmeli.",
      "techW.e-spinner": "Il\u0131k suda aktif Egli; s\u0131\u011F k\u0131y\u0131, sabah ve ak\u015Fam.",
      "tech.e-crank": "K\xFC\xE7\xFCk wobbler (crank)",
      "techS.e-crank": "4\u20137 cm s\u0131\u011F veya orta dalan wobbler",
      "techR.e-crank": "D\xFCzg\xFCn \xE7ek, ta\u015Fa hafif\xE7e de\u011Fdir, k\u0131sa duraklar ver.",
      "techW.e-crank": "Il\u0131k suda s\u0131\u011F kesimler ve kenarlar.",
      "tech.e-pose": "\u015Eamand\u0131ra + solucan",
      "techS.e-pose": "\u0130nce \u015Famand\u0131ra (at\u0131\u015F a\u011F\u0131rl\u0131\u011F\u0131 7\u201312 g), kanca #8\u2013#12, solucan veya kurt\xE7uk, dibin biraz \xFCst\xFCnde",
      "techR.e-pose": "Yem sabit dursun; \u015Famand\u0131ra bat\u0131nca birka\xE7 saniye bekle, sonra vur.",
      "techW.e-pose": "Do\u011Fal yem; so\u011Fuk suda ve sakin havada da \xE7al\u0131\u015F\u0131r.",
      "tech.z-jig": "Jig (Zander)",
      "techS.z-jig": "10\u201312 cm shad, jig kafas\u0131 14\u201328 g",
      "techR.z-jig": "Dip temasl\u0131 ad\u0131m ad\u0131m \xE7eki\u015F: 2 makara turu, d\xFC\u015Fmeye b\u0131rak; vuru\u015F d\xFC\u015F\xFC\u015Fte gelir.",
      "techW.z-jig": "Derin kenarlar, ak\u015Fam ve gece; en iyi d\xF6nem sonbahar.",
      "tech.z-dropshot": "Dropshot (Zander)",
      "techS.z-dropshot": "Kur\u015Fun 10\u201320 g, kanca #1\u20132/0, 7\u201310 cm ince yem, k\xF6stek 30\u201360 cm",
      "techR.z-dropshot": "Yerinde \xE7ok yava\u015F oynat, uzun duraklar ver.",
      "techW.z-dropshot": "So\u011Fuk suda, g\xFCnd\xFCz derinde duran Zander i\xE7in.",
      "tech.z-wobbler": "\u0130nce wobbler (gece)",
      "techS.z-wobbler": "9\u201313 cm ince, s\u0131\u011F dalan wobbler",
      "techR.z-wobbler": "\xC7ok yava\u015F ve d\xFCzg\xFCn \xE7ek, s\u0131\u011F k\u0131y\u0131 boyunca.",
      "techW.z-wobbler": "Gece ve alacakaranl\u0131kta Zander s\u0131\u011Fa \xE7\u0131kar; \u0131l\u0131k mevsimde.",
      "tech.z-deadbait": "\xD6l\xFC yem bal\u0131\u011F\u0131 (dip)",
      "techS.z-deadbait": "\xD6l\xFC yem bal\u0131\u011F\u0131, kayan kur\u015Fun 15\u201330 g, fluorokarbon k\xF6stek, kanca #1\u20132/0",
      "techR.z-deadbait": "Dipte beklet, ipi gev\u015Fek tut; vuru\u015Fta birka\xE7 saniye ver.",
      "techW.z-deadbait": "Ak\u015Fam ve gece, so\u011Fuk suda; yem bal\u0131\u011F\u0131 kural\u0131 g\xF6le g\xF6re de\u011Fi\u015Fir.",
      "tech.h-shad": "B\xFCy\xFCk shad (Hecht)",
      "techS.h-shad": "10\u201318 cm shad, jig kafas\u0131 15\u201330 g, \xE7elik k\xF6stek",
      "techR.h-shad": "Dip temasl\u0131 ya da orta suda dalgal\u0131 \xE7eki\u015F, duraklarla.",
      "techW.h-shad": "Sonbahar ve k\u0131\u015F, daha derin kenarlar.",
      "tech.h-spinner": "Spinner / ka\u015F\u0131k (Hecht)",
      "techS.h-spinner": "B\xFCy\xFCk spinner boy 4\u20135 veya 15\u201330 g ka\u015F\u0131k, \xE7elik k\xF6stek",
      "techR.h-spinner": "Yosun kenar\u0131 boyunca d\xFCzg\xFCn, ara ara kesik \xE7eki\u015F.",
      "techW.h-spinner": "Il\u0131k mevsim, s\u0131\u011F ve yosunlu k\u0131y\u0131.",
      "tech.h-jerk": "Jerkbait / wobbler",
      "techS.h-jerk": "10\u201315 cm jerkbait veya wobbler, \xE7elik k\xF6stek",
      "techR.h-jerk": "Ritmik \xE7ekmeler ve duraklar; vuru\u015F \xE7o\u011Fu zaman durakta gelir.",
      "techW.h-jerk": "\u0130lkbahar sonu ve sonbahar, s\u0131\u011F kenarlar.",
      "tech.h-deadbait": "\xD6l\xFC yem bal\u0131\u011F\u0131 (\u015Famand\u0131ra)",
      "techS.h-deadbait": "\xD6l\xFC yem bal\u0131\u011F\u0131 \u015Famand\u0131ra alt\u0131nda, \xE7elik k\xF6stek, ikili kanca tak\u0131m\u0131",
      "techR.h-deadbait": "Yosun kenar\u0131nda beklet; \u015Famand\u0131ra gidince k\u0131sa bekle, sonra vur.",
      "techW.h-deadbait": "So\u011Fuk su ve k\u0131\u015F; yem bal\u0131\u011F\u0131 kural\u0131 g\xF6le g\xF6re de\u011Fi\u015Fir.",
      "tk.r.tooShallow": "At\u0131\u015F mesafesinde yaln\u0131zca ~{d} m: bu y\xF6ntem en az {need} m ister.",
      "tk.r.deepShallowLure": "~{d} m derin: bu s\u0131\u011F yem yaln\u0131zca k\u0131y\u0131 kenar\u0131nda i\u015Fe yarar.",
      "tk.r.deepGood": "~{d} m derinlik ula\u015F\u0131labilir: dip y\xF6ntemi i\xE7in iyi.",
      "tk.r.coldSlow": "Su {t} \xB0C: bal\u0131k yava\u015F, yava\u015F sunum avantajl\u0131.",
      "tk.r.coldFast": "Su {t} \xB0C: h\u0131zl\u0131 yemler so\u011Fuk suda zay\u0131f.",
      "tk.r.coolSlow": "Su {t} \xB0C: yava\u015F sunum biraz daha iyi.",
      "tk.r.coolFast": "Su {t} \xB0C: h\u0131zl\u0131 yem i\xE7in su biraz so\u011Fuk.",
      "tk.r.warmFast": "Su {t} \xB0C: bal\u0131k aktif, h\u0131zl\u0131 yem iyi.",
      "tk.r.warmSlow": "Su {t} \xB0C: \xE7ok yava\u015F sunuma s\u0131cak suda daha az gerek var.",
      "tk.r.noTemp": "Su s\u0131cakl\u0131\u011F\u0131 bilinmiyor: s\u0131cakl\u0131k de\u011Ferlendirilemedi.",
      "tk.r.windHard": "R\xFCzgar {w} km/sa: bu y\xF6ntemde ip kontrol\xFC zor.",
      "tk.r.windGood": "R\xFCzgar {w} km/sa: a\u011F\u0131r dip y\xF6ntemi r\xFCzgarda iyi \xE7al\u0131\u015F\u0131r.",
      "tk.r.calmFinesse": "Sakin hava: ince sunum i\xE7in ideal.",
      "tk.r.nightMethod": "Karanl\u0131k: bu bir gece y\xF6ntemi.",
      "tk.r.nightOnly": "G\xFCnd\xFCz: bu y\xF6ntem karanl\u0131kta etkili.",
      "tk.r.lightBad": "Bu \u0131\u015F\u0131kta zay\u0131f: gece g\xF6rsel yemler az i\u015Fe yarar.",
      "tk.r.lowLight": "Az \u0131\u015F\u0131k: hareketli yem i\xE7in iyi zaman.",
      "tk.r.season": "Bu mevsimde bilinen etkili y\xF6ntem.",
      "tk.r.baitRule": "Yem bal\u0131\u011F\u0131: canl\u0131 yem bal\u0131\u011F\u0131 bir\xE7ok g\xF6lde yasak, \xF6l\xFC yem bal\u0131\u011F\u0131 da kurala ba\u011Fl\u0131; g\xF6l\xFCn kural\u0131na bak.",
      "tk.alts": "Di\u011Fer uygun y\xF6ntemler",
      "bd.all": "{n} ba\u015Far\u0131n\u0131n hepsini g\xF6ster",
      "cm.todayOne": "bug\xFCn 1 av",
      "cm.foryou": "Senin i\xE7in",
      "cm.todayT": "\u015Eu an nerede \u0131s\u0131r\u0131yor?",
      "cm.todayN": "bug\xFCn {n} av",
      "cm.question": "Soru",
      "cm.answer": "Cevapla",
      "cm.reply": "Yan\u0131tla",
      "cm.replyingTo": "{name} ki\u015Fisine yan\u0131t",
      "cm.kindCatch": "Av",
      "cm.kindQ": "Herkese sor",
      "cm.qLabel": "Sorun",
      "cm.qPh": "\xF6rn. {lake}\u2019de \u015Fu an levrek i\xE7in ne \xE7al\u0131\u015F\u0131yor?",
      "cm.qSend": "Soruyu g\xF6nder",
      "cm.qShort": "L\xFCtfen sorunu biraz daha a\xE7\u0131k yaz (en az 8 karakter).",
      "cm.act.reply": "{name} sana yan\u0131t verdi:",
      "cm.act.mention": "{name} senden bahsetti:",
      "cm.act.post": "{name} bir av payla\u015Ft\u0131",
      "n.social": "Topluluk: Petri Heil, yorum, takip\xE7i (g\xFCnde en fazla 2)",
      "push.s.title": "Bisszyt toplulu\u011Fu",
      "push.s.likes": "Av\u0131na {n}\xD7 Petri Heil",
      "push.s.comments": "{n} yeni yorum",
      "push.s.follows": "{n} yeni takip\xE7i",
      "push.s.post1": "{name} bir av payla\u015Ft\u0131",
      "push.s.posts": "takip ettiklerinden {n} yeni av",
      "bd.title": "Ba\u015Far\u0131lar ({n}/{all})",
      "bd.records": "Rekorlar\u0131n",
      "bd.patterns": "Senin desenlerin",
      "bd.first": "\u0130lk av",
      "bd.first.d": "Petri Heil \u2013 ba\u015Flang\u0131\xE7!",
      "bd.fish10": "10 bal\u0131k",
      "bd.fish10.d": "\xC7ift hane.",
      "bd.fish50": "50 bal\u0131k",
      "bd.fish50.d": "Tecr\xFCbeli k\u0131y\u0131 bal\u0131k\xE7\u0131s\u0131.",
      "bd.species3": "3 t\xFCr",
      "bd.species3.d": "\xC7ok y\xF6nl\xFC.",
      "bd.species5": "5 t\xFCr",
      "bd.species5.d": "T\xFCr koleksiyoncusu.",
      "bd.days10": "10 bal\u0131k g\xFCn\xFC",
      "bd.days10.d": "Sebat eden kazan\u0131r.",
      "bd.days30": "30 bal\u0131k g\xFCn\xFC",
      "bd.days30.d": "G\xF6l seni tan\u0131yor.",
      "bd.early": "Erkenci",
      "bd.early.d": "Saat 7\u2019den \xF6nce av.",
      "bd.late": "Ak\u015Fam bal\u0131k\xE7\u0131s\u0131",
      "bd.late.d": "Saat 20\u2019den sonra av.",
      "bd.bigEgli": "30 cm+ levrek",
      "bd.bigEgli.d": "Ger\xE7ek bir iri!",
      "bd.bigHecht": "70 cm+ turna",
      "bd.bigHecht.d": "Sayg\u0131!",
      "bd.bigZander": "60 cm+ sudak",
      "bd.bigZander.d": "Cam g\xF6z ustas\u0131.",
      "bd.honest": "D\xFCr\xFCst av g\xFCnl\xFC\u011F\xFC",
      "bd.honest.d": "5 bo\u015F g\xFCn kaydedildi \u2013 uygulama en \xE7ok b\xF6yle \xF6\u011Frenir.",
      "bd.photos": "Foto\u011Fraf\xE7\u0131",
      "bd.photos.d": "Foto\u011Frafl\u0131 5 av.",
      "bite.more": "Daha fazla: neden, alternatifler, kurallar",
      "cm.postGone": "Bu payla\u015F\u0131m art\u0131k yok.",
      "cm.blocked": "Engellendi \u2013 bu ki\u015Fiyi art\u0131k g\xF6rmeyeceksin.",
      "cm.activity": "Bildirimler",
      "cm.following": "Takip ettiklerim",
      "cm.allFish": "T\xFCm bal\u0131klar",
      "cm.top": "Haftan\u0131n avlar\u0131",
      "cm.followEmpty": "Hen\xFCz bo\u015F. Bir profile dokun \u2192 \u201CTakip et\u201D, avlar\u0131n\u0131 burada g\xF6r\xFCrs\xFCn.",
      "cm.rulesT": "Topluluk kurallar\u0131",
      "cm.rule1": "Sadece kendi foto\u011Fraflar\u0131n ve ger\xE7ek avlar\u0131n.",
      "cm.rule2": "Sayg\u0131: hakaret, nefret s\xF6ylemi ve taciz yok \u2013 s\u0131f\u0131r tolerans.",
      "cm.rule3": "Av yasaklar\u0131na, asgari boylara ve bal\u0131k\xE7\u0131l\u0131k hukukuna uy \u2013 ihlal g\xF6steren payla\u015F\u0131m yok.",
      "cm.rule4": "Reklam, spam ve ba\u015Fkalar\u0131n\u0131n \xF6zel bilgileri yok.",
      "cm.rule5": "\u201C\xB7\xB7\xB7\u201D ile bildir: bildirimleri 24 saat i\xE7inde inceler, kurallara ayk\u0131r\u0131 i\xE7erik ve hesaplar\u0131 kald\u0131r\u0131r\u0131z. Herkesi engelleyebilirsin.",
      "cm.rulesOk": "Kabul ediyorum",
      "cm.water": "Su",
      "cm.air": "Hava",
      "cm.wind": "R\xFCzg\xE2r",
      "cm.linkCopied": "Link kopyaland\u0131",
      "cm.share": "Payla\u015F",
      "cm.block": "Engelle",
      "cm.unblock": "Engeli kald\u0131r",
      "cm.blockedInfo": "Bu ki\u015Fiyi engelledin.",
      "cm.offensive": "L\xFCtfen hakaret etme \u2013 metin g\xF6nderilmedi.",
      "cm.catches": "av",
      "cm.followers": "takip\xE7i",
      "cm.followingN": "takip",
      "cm.follow": "Takip et",
      "cm.unfollow": "Takiptesin \u2713",
      "cm.noActivity": "Hen\xFCz bir \u015Fey yok. Bir av payla\u015F \u2013 Petri Heil, yorumlar ve yeni takip\xE7iler burada g\xF6r\xFCn\xFCr.",
      "cm.act.like": "{name}: Petri Heil!",
      "cm.act.comment": "{name} yorum yapt\u0131:",
      "cm.act.follow": "{name} seni takip etmeye ba\u015Flad\u0131",
      "cm.method": "Y\xF6ntem",
      "cm.condAdd": "Ko\u015Fullar\u0131 g\xF6ster",
      "set.support": "Yard\u0131m ve ileti\u015Fim",
      "set.supportB": "Soru, hata ya da toplulukta bir sorun mu var? Bize yaz.",
      "sp.Nase": "Nase",
      "sp.Aal": "Y\u0131lan bal\u0131\u011F\u0131",
      "sp.Regenbogenforelle": "G\xF6kku\u015Fa\u011F\u0131 alabal\u0131\u011F\u0131",
      "am.title": "Benim av\u0131m",
      "am.intro": "Her \xF6neri sana uysun diye: patentli ya da patentsiz, y\xF6ntemlerin, bal\u0131klar\u0131n, oltalar\u0131n.",
      "am.open": "Av\u0131m\u0131 ayarla (patent, y\xF6ntemler, oltalar)",
      "am.permitT": "Patent",
      "am.permitQ": "{lake} g\xF6l\xFCnde avlan\u0131yorum:",
      "am.patent": "patentle",
      "am.free": "patentsiz",
      "am.unknown": "bilmiyorum",
      "am.withPatent": "patentle",
      "am.withoutPatent": "patentsiz (serbest avc\u0131l\u0131k)",
      "am.onlyPatent": "{lake} g\xF6l\xFCnde avlanmak sadece patentle serbest (yeti\u015Fkinler i\xE7in serbest avc\u0131l\u0131k yok).",
      "am.freeUnclear": "{lake} g\xF6l\xFCnde patentsiz avlan\u0131l\u0131p avlan\u0131lamayaca\u011F\u0131 resmi metinlerde net de\u011Fil (do\u011Frulanmad\u0131). Bu y\xFCzden patentli kabul ediyoruz.",
      "am.buy": "{lake} i\xE7in patent al",
      "am.f.rods": "en fazla {n} olta",
      "am.f.barbless": "\xE7entiksiz tek i\u011Fne",
      "am.f.float": "sabit \u015Famand\u0131ra zorunlu",
      "am.f.noLures": "suni yem yok (silikon, jig, ka\u015F\u0131k, rapala yok)",
      "am.f.luresUnverified": "suni yem: resmi metinde d\xFCzenlenmemi\u015F (do\u011Frulanmad\u0131) \u2013 patentsiz \xF6nermiyoruz",
      "am.f.noBaitfish": "yem bal\u0131\u011F\u0131 yok",
      "am.f.flies": "sinek serbest",
      "am.f.card": "\xFCcretsiz serbest avc\u0131l\u0131k kart\u0131 gerekli",
      "am.freeRulesHere": "{lake} g\xF6l\xFCnde patentsiz:",
      "am.hidden": "Gizlenen: {n}",
      "am.hiddenFree": "burada patentsiz yasak",
      "am.hiddenUnverified": "patentsiz do\u011Frulanmad\u0131",
      "am.noneFree": "Patentsiz avlan\u0131rken {lake} g\xF6l\xFCnde {species} i\xE7in kesin serbest olan bir y\xF6ntem kalm\u0131yor.",
      "am.noneMethod": "Se\xE7ti\u011Fin y\xF6ntemlerle {species} i\xE7in uygun tak\u0131m yok.",
      "am.tryEgli": "\u0130pucu: Egli do\u011Fal yemle (\u015Famand\u0131ra alt\u0131nda solucan) patentsiz tutulabilir \u2013 yukar\u0131dan hedef bal\u0131k olarak Egli'yi se\xE7.",
      "am.yourRod": "Senin oltana uyar: {rod}",
      "am.methodsT": "Neyle avlan\u0131yorsun?",
      "am.m.natural": "Do\u011Fal yem",
      "am.md.natural": "Solucan, kurt\xE7uk, hamur \u2013 \u015Famand\u0131rayla ya da dipte",
      "am.m.soft": "Silikon & jig",
      "am.md.soft": "Jig kafa + silikon yem",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Dropshot, Texas, Carolina",
      "am.m.hard": "Sert yemler",
      "am.md.hard": "Ka\u015F\u0131k, rapala, jerkbait",
      "am.m.deadbait": "Yem bal\u0131\u011F\u0131",
      "am.md.deadbait": "\xF6l\xFC yem bal\u0131\u011F\u0131 (serbest olan yerde)",
      "am.targetsT": "{lake} g\xF6l\xFCndeki bal\u0131klar\u0131n",
      "am.noScore": "Bu bal\u0131k i\xE7in hen\xFCz vuru\u015F saati hesaplam\u0131yoruz; kurallar yine de ge\xE7erli.",
      "am.rodsT": "Oltalar\u0131m",
      "am.rodsB": "At\u0131\u015F a\u011F\u0131rl\u0131\u011F\u0131n\u0131 girersen Bisszyt bug\xFCn hangi oltay\u0131 alaca\u011F\u0131n\u0131 s\xF6yler.",
      "am.from": "min g",
      "am.to": "maks g",
      "am.private": "Buradaki her \u015Fey telefonunda kal\u0131r, kimse g\xF6remez.",
      "tech.e-grund": "Dip tak\u0131m\u0131 + solucan",
      "techS.e-grund": "Kayar kur\u015Fun 10\u201325 g, k\xF6stek 50\u201380 cm, tek i\u011Fne #8\u2013#10, dipte solucan veya kurt\xE7uk",
      "techR.e-grund": "Hafif gergin bekle; k\xFC\xE7\xFCk vuru\u015Flarda k\u0131sa misina ver, sonra tasma yap.",
      "techW.e-grund": "Dipte do\u011Fal yem; r\xFCzg\xE2rda ve k\u0131y\u0131 \xF6n\xFC derinse iyi.",
      "gate.tomorrow": "yar\u0131n",
      "w.start": "Ba\u015Flayal\u0131m",
      "w.step": "Ad\u0131m {n} / 3",
      "w.free": "Hesap yok, kart yok \u2013 sadece dene.",
      "w.invited": "Davet aktif (kod {code}): ilk \xF6demende tak\u0131m i\xE7in CHF 5 bakiye kazan\u0131rs\u0131n.",
      "w.spotT": "Nerede bal\u0131k tutuyorsun?",
      "w.spotB": "En yak\u0131n g\xF6l k\u0131y\u0131s\u0131n\u0131 buluyor ve oradaki canl\u0131 verilerle hemen hesapl\u0131yoruz.",
      "w.fishT": "Ne tutmak istiyorsun?",
      "w.fishB": "\xD6nce bu bal\u0131k i\xE7in saatleri ve tak\u0131mlar\u0131 g\xF6steriyoruz. \u0130stedi\u011Fin zaman de\u011Fi\u015Ftirebilirsin.",
      "w.fishAll": "Ne vurursa",
      "w.nameL": "Sana nas\u0131l hitap edelim? (iste\u011Fe ba\u011Fl\u0131)",
      "w.namePh": "Ad\u0131n",
      "w.go": "Vuru\u015F saatimi g\xF6ster",
      "w.nameWhy": "Sadece ad\u0131n, Bisszyt seni selamlas\u0131n diye. Telefonunda kal\u0131r.",
      "tour.hi": "Selam {name}!",
      "tour.1t": "Bu senin vuru\u015F skorun.",
      "tour.1b": "0'dan 100'e: bug\xFCn senin yerinde bal\u0131\u011F\u0131n ne kadar iyi vurdu\u011Fu. R\xFCzg\xE2r, bas\u0131n\xE7, \u0131\u015F\u0131k, su s\u0131cakl\u0131\u011F\u0131 ve yasak d\xF6nemler zaten hesaba kat\u0131ld\u0131.",
      "tour.2t": "En iyi saatler",
      "tour.2b": "Ye\u015Fil demek: hadi. Nedenini g\xF6rmek i\xE7in bir g\xFCne ya da saate dokun.",
      "tour.3t": "Oltaya ne tak\u0131l\u0131r",
      "tour.3b": "Su s\u0131cakl\u0131\u011F\u0131na, r\xFCzg\xE2ra ve bal\u0131\u011Fa uygun tak\u0131m \u2013 a\u011F\u0131rl\u0131k, derinlik ve h\u0131zla. K\u0131y\u0131da tahmin y\xFCr\xFCtmek yok.",
      "tour.4t": "\xD6n\xFCndeki derinlik",
      "tour.4b": "K\u0131y\u0131dan g\xF6le derinlik profili: kenara ula\u015Fmak i\xE7in ne kadar uza\u011Fa atman gerekti\u011Fini g\xF6r\xFCrs\xFCn.",
      "tour.5t": "T\xFCm \u0130svi\xE7re'den avlar",
      "tour.5b": "Toplulukta ba\u015Fkalar\u0131n\u0131n bug\xFCn ne tuttu\u011Funu g\xF6r\xFCr, kendi av\u0131n\u0131 payla\u015F\u0131rs\u0131n.",
      "tour.6t": "En iyi zaman\u0131 bir daha ka\xE7\u0131rma",
      "tour.6b": "\u0130yi bir g\xFCnden \xF6nceki ak\u015Fam haber veririz, f\u0131rt\u0131nada uyar\u0131r\u0131z \u2013 ad\u0131nla, reklams\u0131z.",
      "tour.home": "\u0130pucu: Safari'de Payla\u015F \u203A \xABAna Ekrana Ekle\xBBye dokun. B\xF6ylece Bisszyt uygulama gibi a\xE7\u0131l\u0131r ve en iyi zamandan \xF6nce seni hat\u0131rlatabilir.",
      "tour.next": "\u0130leri",
      "tour.skip": "Ge\xE7",
      "tour.done": "Ba\u015Flayal\u0131m",
      "tour.later": "Sonra",
      "tour.notif": "Evet, hat\u0131rlat",
      "tour.notifFail": "Bildirimler a\xE7\u0131lamad\u0131. Ayarlar'da bulabilirsin.",
      "trial.inviteT": "{name}, Bisszyt'i {n} g\xFCn \xFCcretsiz dene",
      "trial.inviteT0": "Bisszyt'i {n} g\xFCn \xFCcretsiz dene",
      "trial.used": "Bisszyt'i {n} g\xFCn kulland\u0131n.",
      "trial.catches": "Av defterinde: {n}.",
      "trial.inviteB": "Bug\xFCn CHF 0. Sonra ayda {y}'den ba\u015Flayarak (y\u0131ll\u0131k plan). Bitmeden 2 g\xFCn \xF6nce hat\u0131rlat\u0131r\u0131z; tek dokunu\u015Fla iptal.",
      "trial.preview": "{n} g\xFCn daha her \u015Fey a\xE7\u0131k \u2013 denemesiz de.",
      "trial.preview1": "Bug\xFCn her \u015Fey h\xE2l\xE2 denemesiz a\xE7\u0131k.",
      "trial.inviteBtn": "{n} g\xFCnl\xFCk \xFCcretsiz denemeyi g\xF6r",
      "gate.kickerName": "Gr\xFCezi {name}! Bug\xFCn senin yerinde:",
      "gate.keep": "\xDCcretsiz denemeyle her \u015Fey kesintisiz devam eder.",
      "pro.terms": "Deneme {n} g\xFCn s\xFCrer; bitmeden iptal edersen hi\xE7bir \u015Fey \xF6demezsin. Abonelik otomatik yenilenir ve istedi\u011Fin zaman iptal edilebilir: Bisszyt'te Ayarlar \u203A Bisszyt Pro \u203A Aboneli\u011Fi y\xF6net (App Store veya Google Play'den ald\u0131ysan oradan).",
      "push.stormTitleS": "{spot}: f\u0131rt\u0131na uyar\u0131s\u0131",
      "push.stormN": "{name}, dikkat \u2014 {what}: saat {hour}:00 civar\u0131.",
      "push.dailyTitleS": "Yar\u0131n: {spot}",
      "push.dailyN": "{name}, yar\u0131n en iyi saat {hour}:00 civar\u0131: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, bildirimler \xE7al\u0131\u015F\u0131yor \u2713",
      "mail.subject": "Bisszyt giri\u015F ba\u011Flant\u0131n",
      "mail.body": "Bisszyt'e girmek i\xE7in butona dokun. Ba\u011Flant\u0131 15 dakika ve yaln\u0131zca bir kez ge\xE7erli.",
      "mail.button": "Bisszyt'e giri\u015F yap",
      "mail.ignore": "Bunu sen istemediysen bu e-postay\u0131 yok say.",
      "cm.emailLabel": "E-posta",
      "cm.emailSend": "Giri\u015F ba\u011Flant\u0131s\u0131 g\xF6nder",
      "cm.emailSent": "Ba\u011Flant\u0131 g\xF6nderildi. E-postay\u0131 bu cihazda a\xE7 ve butona dokun.",
      "cm.emailFail": "G\xF6nderilemedi. L\xFCtfen sonra tekrar dene.",
      "cm.emailMany": "\xC7ok fazla deneme. 15 dakika sonra tekrar dene.",
      "cm.or": "veya",
      "cm.loginOk": "Giri\u015F yapt\u0131n.",
      "cm.loginBad": "Bu giri\u015F ba\u011Flant\u0131s\u0131n\u0131n s\xFCresi dolmu\u015F ya da zaten kullan\u0131lm\u0131\u015F.",
      "shop.payMixed": "\xD6de: c\xFCzdandan {w} + kartla {c}",
      "adm.st.new": "Yeni",
      "adm.st.ordered": "Sipari\u015F verildi",
      "adm.st.shipped": "G\xF6nderildi",
      "adm.st.cancelled": "\u0130ptal",
      "trial.ends": "\xDCcretsiz denemen {day} bitiyor; sonra abonelik ba\u015Flar: {price}. \u0130stemezsen bug\xFCn iptal edebilirsin.",
      "pro.tl.day5B": "Biti\u015Ften 2 g\xFCn \xF6nce uygulamada hat\u0131rlat\u0131r\u0131z",
      "ch.made": "\u0130svi\xE7re g\xF6lleri i\xE7in yap\u0131ld\u0131",
      "cm.allCH": "T\xFCm \u0130svi\xE7re",
      "cm.emptyFeed": "Hen\xFCz payla\u015F\u0131m yok. \u0130lk av\u0131 sen payla\u015F!",
      "cm.like": "Petri Heil",
      "cm.comments": "Yorumlar",
      "cm.showComments": "Yorumlar ({n})",
      "cm.loadMore": "Daha fazla",
      "cm.featured": "\xD6ne \xE7\u0131kan profil",
      "cm.menu": "Se\xE7enekler",
      "cm.noComments": "Hen\xFCz yorum yok. \u0130lk yorumu sen yaz.",
      "cm.writeComment": "Yorum yaz\u2026",
      "cm.send": "G\xF6nder",
      "cm.noPosts": "Hen\xFCz payla\u015F\u0131m yok.",
      "cm.caption": "A\xE7\u0131klama",
      "cm.captionPh": "Nas\u0131l tuttun? Yem, saat, hava\u2026",
      "cm.length": "Boy (cm)",
      "jr.shareCommunity": "Toplulukta payla\u015F",
      "im.title": "Davet et, kazan: hesap",
      "im.friends": "Arkada\u015F",
      "im.monthlyPlan": "Ayl\u0131k plan",
      "im.yearlyPlan": "Y\u0131ll\u0131k plan",
      "im.sets": "\xD6rnek: ayl\u0131k plandaki 10 arkada\u015F y\u0131lda {set} de\u011Ferindeki Dropshot setinden {n} tane eder.",
      "im.note": "Her \xF6demede %15: ayl\u0131k planda {m}, y\u0131ll\u0131k planda {y}. Yaln\u0131zca arkada\u015F\u0131n ger\xE7ekten \xF6dedi\u011Finde.",
      "adm.orders": "Sipari\u015Fler ({n})",
      "adm.none": "Hen\xFCz sipari\u015F yok.",
      "shop.walletHas": "C\xFCzdan\u0131nda: {v}",
      "shop.payWallet": "C\xFCzdanla \xF6de: {v}",
      "shop.ordered": "Sipari\u015Fin al\u0131nd\u0131. Decathlon'dan sipari\u015F edip adresine g\xF6nderece\u011Fiz.",
      "shop.orderFail": "Sipari\u015F g\xF6nderilemedi. Adresi kontrol edip tekrar dene.",
      "shop.a.name": "Ad soyad",
      "shop.a.street": "Sokak ve numara",
      "shop.a.zip": "Posta kodu",
      "shop.a.city": "\u015Eehir",
      "qc.petri": "Petri Heil, {name}! Bunu bir bal\u0131k\xE7\u0131 arkada\u015F\u0131na g\xF6ster.",
      "qc.petri0": "Petri Heil! Bunu bir bal\u0131k\xE7\u0131 arkada\u015F\u0131na g\xF6ster.",
      "wl.title": "C\xFCzdan\u0131m",
      "wl.pitch": "Arkada\u015F\u0131n\u0131 davet et: o her \xF6deme yapt\u0131\u011F\u0131nda \xF6demesinin %15'i senin c\xFCzdan\u0131na. C\xFCzdan\u0131nla tak\u0131m sipari\u015F edersin.",
      "wl.yourCode": "Davet kodun",
      "wl.invite": "Arkada\u015F\u0131n\u0131 davet et",
      "wl.active": "aktif arkada\u015F",
      "wl.perMonth": "\u015Fu an ayl\u0131k kazan\xE7",
      "wl.pending": "bekleyen",
      "wl.toOrder": "\u0130lk sipari\u015Fe {v} kald\u0131 (en az CHF 30)",
      "wl.canOrder": "C\xFCzdan\u0131nla sipari\u015F verebilirsin",
      "wl.codePh": "Davet kodu (varsa)",
      "wl.redeem": "Kullan",
      "wl.claimed": "Kod eklendi, te\u015Fekk\xFCrler!",
      "wl.rules": "Kazan\xE7 yaln\u0131zca arkada\u015F\u0131n \xF6dedi\u011Fi g\xFCnlerde yaz\u0131l\u0131r ve 14 g\xFCn sonra kullan\u0131labilir. \u0130ade edilen \xF6demenin kazanc\u0131 geri al\u0131n\u0131r. Bakiye nakde \xE7evrilmez, tak\u0131m sipari\u015Finde kullan\u0131l\u0131r. Yaln\u0131zca do\u011Frudan davet etti\u011Fin ki\u015Filerden kazan\u0131rs\u0131n.",
      "wl.shareText": "{name} seni Bisszyt'e davet ediyor: g\xF6l, r\xFCzgar ve su s\u0131cakl\u0131\u011F\u0131na g\xF6re en iyi av saati. Kodum: {code}",
      "wl.st.none": "hen\xFCz ba\u015Flamad\u0131",
      "wl.st.trial": "denemede",
      "wl.st.active": "aktif",
      "wl.st.past_due": "\xF6deme bekliyor",
      "wl.st.canceled": "b\u0131rakt\u0131",
      "wl.e.code": "Kod ge\xE7ersiz.",
      "wl.e.already": "Zaten bir davet kodun var.",
      "wl.e.too_late": "Kod yaln\u0131zca kay\u0131ttan sonraki 7 g\xFCn i\xE7inde eklenebilir.",
      "wl.e.already_paying": "Abone olduktan sonra kod eklenemez.",
      "wl.e.unknown": "Bu kodu bulamad\u0131k.",
      "wl.e.self": "Kendi kodunu kullanamazs\u0131n.",
      "pro.tl.today": "Bug\xFCn",
      "pro.tl.todayB": "Her \u015Fey a\xE7\u0131k, CHF 0",
      "pro.tl.day5": "5. g\xFCn",
      "pro.tl.day7": "7. g\xFCn",
      "pro.tl.day7B": "Abonelik ba\u015Flar: {v}; istedi\u011Fin zaman iptal",
      "pro.manage": "Aboneli\u011Fi y\xF6net",
      "pro.fail": "Bir sorun oldu. Tekrar dene.",
      "gate.kicker": "Gr\xFCezi! Bug\xFCn senin yerin i\xE7in:",
      "gate.window": "En iyi saat {w}",
      "gate.noWindow": "Bug\xFCn belirgin bir iyi pencere yok",
      "gate.score": "G\xFCn\xFCn puan\u0131 {n}/100",
      "shop.title": "Tak\u0131m setleri",
      "shop.intro": "Her y\xF6ntem i\xE7in ne gerekti\u011Fini tek listede toplad\u0131k. \xDCr\xFCnler Decathlon Schweiz'dan senin i\xE7in sipari\u015F edilir ve adresine g\xF6nderilir.",
      "shop.setFor": "{tech} i\xE7in set",
      "shop.partsOnly": "Sadece aksesuar",
      "shop.complete": "Olta + makara dahil",
      "shop.view": "Decathlon'da g\xF6r",
      "shop.add": "Sepete ekle",
      "shop.added": "Sepete eklendi",
      "shop.cart": "Sepet",
      "shop.clear": "Bo\u015Falt",
      "shop.total": "Toplam",
      "shop.left": "Sipari\u015Fe {v} kald\u0131 (en az CHF 30)",
      "shop.ready": "Sipari\u015F verilebilir",
      "shop.order": "Sipari\u015F ver",
      "shop.soon": "Sipari\u015F, c\xFCzdan ve \xF6deme App Store / Google Play \xE7\u0131k\u0131\u015F\u0131yla a\xE7\u0131l\u0131yor.",
      "shop.note": "Fiyatlar decathlon.ch'den {date} tarihinde al\u0131nd\u0131 ve de\u011Fi\u015Febilir; ge\xE7erli olan sipari\u015F an\u0131ndaki fiyatt\u0131r. G\xF6rseller \xFCr\xFCn foto\u011Fraf\u0131 de\u011Fil, par\xE7an\u0131n t\xFCr\xFCn\xFC g\xF6steren \xE7izimlerdir.",
      "shop.patent": "Yapay yem bir\xE7ok g\xF6lde patent ister; g\xF6l\xFCn kural\u0131na bak.",
      "shop.openSet": "Bu y\xF6ntem i\xE7in set: {v}",
      "shop.myRods": "Benim oltalar\u0131m",
      "gk.rod": "Olta: yemi atar ve vuru\u015Fu hissettirir",
      "gk.reel": "Makara: misinay\u0131 tutar ve bal\u0131\u011F\u0131 \xE7eker",
      "gk.braid": "\xD6rg\xFC ip: esnemez, vuru\u015Fu do\u011Frudan iletir",
      "gk.fluoro": "Fluorokarbon k\xF6stek: suda neredeyse g\xF6r\xFCnmez",
      "gk.dsweight": "Dropshot kur\u015Funu: tak\u0131m\u0131 dipte tutar",
      "gk.hook": "\u0130\u011Fne: dropshot ve wacky i\xE7in",
      "gk.softbait": "Silikon yem: k\xFC\xE7\xFCk bal\u0131k taklidi",
      "gk.jighead": "Jig kafas\u0131: a\u011F\u0131rl\u0131k ve i\u011Fne bir arada",
      "gk.leader": "\xC7elik k\xF6stek: turnan\u0131n di\u015Flerine kar\u015F\u0131 \u015Fart",
      "gk.shadset": "Haz\u0131r tak\u0131lm\u0131\u015F silikon yemler",
      "set.privacy": "Gizlilik",
      "cm.joinHint": "Av\u0131n\u0131 payla\u015Fmak i\xE7in bir dokunu\u015Fla giri\u015F yap",
      "cm.post": "Av\u0131n\u0131 payla\u015F",
      "cm.latest": "Topluluktan son avlar",
      "cm.ctaLive": "Av\u0131n\u0131n foto\u011Fraf\u0131n\u0131 payla\u015F, istersen yerini yaz; di\u011Fer bal\u0131k\xE7\u0131lar g\xF6rs\xFCn.",
      "cm.delete": "Sil",
      "cm.report": "Bildir",
      "cm.reported": "Bildirildi, te\u015Fekk\xFCrler.",
      "cm.posted": "Payla\u015F\u0131ld\u0131!",
      "cm.signinT": "Giri\u015F yap",
      "cm.signinB": "Av\u0131n\u0131 payla\u015Fmak i\xE7in giri\u015F yap. Sadece ad\u0131n ve e-postan al\u0131n\u0131r; numara ve yer tamamen iste\u011Fe ba\u011Fl\u0131.",
      "cm.signinFail": "Giri\u015F ba\u015Far\u0131s\u0131z oldu. Tekrar dene.",
      "cm.signinPrivacy": "Hesab\u0131n\u0131 ve t\xFCm payla\u015F\u0131mlar\u0131n\u0131 istedi\u011Fin zaman Ayarlar > Profil'den silebilirsin.",
      "cm.needPhoto": "L\xFCtfen bir foto\u011Fraf se\xE7.",
      "cm.postFail": "Payla\u015F\u0131lamad\u0131. Ba\u011Flant\u0131n\u0131 kontrol edip tekrar dene.",
      "cm.pickPhoto": "Foto\u011Fraf se\xE7",
      "cm.species": "Bal\u0131k",
      "cm.date": "Tarih",
      "cm.place": "Yer",
      "cm.placeNote": "Tam konum kaydedilmez, sadece yazd\u0131\u011F\u0131n yer ad\u0131 g\xF6r\xFCn\xFCr. Foto\u011Fraf\u0131n konum bilgisi g\xF6nderilmeden silinir.",
      "cm.sending": "G\xF6nderiliyor\u2026",
      "cm.publish": "Payla\u015F",
      "pf.account": "Giri\u015F: {email}",
      "pf.signout": "\xC7\u0131k\u0131\u015F yap",
      "pf.delAccount": "Hesab\u0131 sil",
      "pf.delConfirm": "Emin misin? Tekrar dokun: hesap ve t\xFCm payla\u015F\u0131mlar silinir",
      "pf.syncFail": "Profil hesab\u0131na kaydedilemedi.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, her avda bir ad\u0131m \xF6nde ol",
      "pro.sub": "{n} g\xFCn \xFCcretsiz dene, sonra y\u0131ll\u0131k veya ayl\u0131k devam et.",
      "pro.yearly": "Y\u0131ll\u0131k",
      "pro.monthly": "Ayl\u0131k",
      "pro.year": "y\u0131l",
      "pro.month": "ay",
      "pro.perMonth": "ayda yaln\u0131zca {v}",
      "pro.vsMonthly": "Ayl\u0131k planla y\u0131lda {v}",
      "pro.flex": "\u0130stedi\u011Fin ay b\u0131rak",
      "pro.value": "Ayda {m}: Decathlon'da bir kutu silikon yemden daha ucuz ({p}). Kar\u015F\u0131l\u0131\u011F\u0131nda bir y\u0131l boyunca her g\xFCn do\u011Fru zaman ve do\u011Fru tak\u0131m.",
      "pro.f.ch": "T\xFCm \u0130svi\xE7re: 36 g\xF6l\xFCn resm\xEE kurallar\u0131, kapal\u0131 sezonlar, minimum boylar",
      "pro.f.days": "10 g\xFCnl\xFCk tahmin: saat saat r\xFCzgar, hamle, ya\u011Fmur, bas\u0131n\xE7",
      "pro.f.water": "G\xF6l suyu s\u0131cakl\u0131\u011F\u0131 ve 22 g\xF6lde derinlik haritas\u0131",
      "pro.f.best": "Her g\xFCn en iyi av saatleri ve hedef bal\u0131k analizi",
      "pro.f.tackle": "O anki ko\u015Fullara g\xF6re tak\u0131m: 15 y\xF6ntem, a\u011F\u0131rl\u0131k, renk, \xE7eki\u015F",
      "pro.f.map": "Haritada kendi yerin, k\u0131y\u0131 noktalar\u0131 ve yol tarifi",
      "pro.f.log": "Av defteri ve senin avlar\u0131ndan \xF6\u011Frenen ki\u015Fisel tahmin",
      "pro.f.community": "Topluluk: bal\u0131k\xE7\u0131lar\u0131n avlar\u0131 ve yerleri",
      "pro.f.noads": "S\u0131n\u0131rs\u0131z kullan\u0131m, reklam yok",
      "pro.cta": "{n} g\xFCn \xFCcretsiz ba\u015Fla",
      "pro.soon": "Abonelik App Store ve Google Play \xE7\u0131k\u0131\u015F\u0131yla ba\u015Fl\u0131yor. O zamana kadar her \u015Fey \xFCcretsiz a\xE7\u0131k.",
      "pf.createT": "Profilini olu\u015Ftur",
      "pf.createB": "Sadece ad\u0131n yeter: uygulama seninle ad\u0131nla konu\u015Fur. Foto\u011Fraf, numara ve favori yer istersen.",
      "pf.create": "Olu\u015Ftur",
      "pf.edit": "D\xFCzenle",
      "pf.phonePublic": "di\u011Fer bal\u0131k\xE7\u0131lara g\xF6r\xFCn\xFCr",
      "pf.phoneHidden": "gizli",
      "pf.needName": "L\xFCtfen ad\u0131n\u0131 yaz.",
      "pf.badEmail": "E-posta adresi ge\xE7ersiz g\xF6r\xFCn\xFCyor.",
      "pf.badPhone": "Telefon numaras\u0131 ge\xE7ersiz g\xF6r\xFCn\xFCyor.",
      "pf.badPhoto": "Foto\u011Fraf okunamad\u0131.",
      "pf.photo": "Foto\u011Fraf",
      "pf.photoRemove": "Kald\u0131r",
      "pf.name": "Ad",
      "pf.email": "E-posta",
      "pf.phone": "Telefon",
      "pf.optional": "iste\u011Fe ba\u011Fl\u0131",
      "pf.showPhone": "Numaram di\u011Fer bal\u0131k\xE7\u0131lara g\xF6r\xFCns\xFCn (birlikte avlanmak i\xE7in)",
      "pf.spot": "En \xE7ok avlad\u0131\u011F\u0131n yer",
      "pf.useSpot": "\u015Eu anki yer",
      "pf.local": "Profilin \u015Fimdilik yaln\u0131zca bu cihazda saklan\u0131r. Hesaplar a\xE7\u0131l\u0131nca hesab\u0131na ta\u015F\u0131yabileceksin.",
      "pf.save": "Kaydet",
      "pf.cancel": "Vazge\xE7",
      "pf.delete": "Profili sil",
      "pf.askT": "Seni tan\u0131yal\u0131m m\u0131?",
      "pf.askB": "Birka\xE7 g\xFCnd\xFCr Bisszyt'i kullan\u0131yorsun. Ad\u0131n\u0131 yazarsan uygulama sana \xF6zel konu\u015Fur. 10 saniye s\xFCrer, gerisi iste\u011Fe ba\u011Fl\u0131.",
      "pf.later": "\u015Eimdi de\u011Fil",
      "gr.m": "G\xFCnayd\u0131n, {name}",
      "gr.d": "\u0130yi g\xFCnler, {name}",
      "gr.e": "\u0130yi ak\u015Famlar, {name}",
      "gr.n": "\u0130yi geceler, {name}",
      "share.cta": "Bal\u0131k\xE7\u0131 arkada\u015F\u0131na g\xF6nder",
      "share.text": "Bu uygulamayla g\xF6l, r\xFCzgar ve su s\u0131cakl\u0131\u011F\u0131na g\xF6re en iyi av saatini g\xF6r\xFCyorum. Bir bak:",
      "share.textName": "{name} sana Bisszyt'i \xF6neriyor: g\xF6l, r\xFCzgar ve su s\u0131cakl\u0131\u011F\u0131na g\xF6re en iyi av saati ve do\u011Fru tak\u0131m.",
      "share.copied": "Link kopyaland\u0131",
      "cm.tab": "Topluluk",
      "cm.dev": "Uygulaman\u0131n geli\u015Ftiricisi",
      "cm.spot": "En \xE7ok avlad\u0131\u011F\u0131 yer",
      "cm.posts": "Payla\u015F\u0131m: {n}",
      "cm.verified": "Do\u011Frulanm\u0131\u015F hesap",
      "cm.ctaT": "Senin av\u0131n da burada g\xF6r\xFCns\xFCn",
      "cm.ctaB": "Yak\u0131nda herkes kendi profilini a\xE7abilecek: av\u0131n\u0131 foto\u011Fraf\u0131yla payla\u015F, istersen en sevdi\u011Fin yeri g\xF6ster ve di\u011Fer bal\u0131k\xE7\u0131larla birlikte avlan. \u015Eimdiden avlar\u0131n\u0131 Kay\u0131tlar'a ekle.",
      "cm.ctaBtn": "Av\u0131m\u0131 kaydet",
      "tk.noneGood": "Bu saat ve noktada belirgin \u015Fekilde uygun bir y\xF6ntem yok; a\u015Fa\u011F\u0131daki en az k\xF6t\xFC se\xE7enek.",
      "tk.weak": "\u015Eu an zay\u0131f ({n})",
      "tk.fit": "Uyum {n}",
      "tk.freeArtificial": "Patentsiz serbest oltada bir\xE7ok g\xF6lde yaln\u0131zca do\u011Fal yem izinli (\xF6r. Bodensee, Walensee, Z\xFCrichsee). Jig, dropshot, spinner gibi yapay yemler i\xE7in genelde patent gerekir; g\xF6l\xFCn kural\u0131na bak.",
      "tk.freeNatural": "Do\u011Fal yem: patentsiz serbest oltada bir\xE7ok g\xF6lde izinli olan tip (\xF6r. Bodensee, Walensee, Z\xFCrichsee); ayr\u0131nt\u0131 g\xF6le g\xF6re de\u011Fi\u015Fir.",
      "tk.lakeGear": "{lake}: resm\xEE tak\u0131m kurallar\u0131",
      "adv.c.worm": "Taze solucan veya kurt\xE7uk",
      "adv.c.deadbait": "G\xF6l\xFCn kendi k\xFC\xE7\xFCk bal\u0131klar\u0131 (kurala bak)",
      "adv.s.still": "Sabit beklet, ara ara \xE7ok hafif oynat"
    };
  }
});

// ../src/i18n/de.ts
var de;
var init_de = __esm({
  "../src/i18n/de.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    de = {
      "app.updated": "Aktualisiert {age}",
      "app.loading": "Wird geladen\u2026",
      "app.auto": "automatisch alle 10 Min.",
      "app.newVersion": "Neue Version verf\xFCgbar.",
      "app.update": "Aktualisieren",
      "app.refresh": "Neu laden",
      "tab.panel": "\xDCbersicht",
      "tab.forecast": "Prognose",
      "tab.fish": "Fische",
      "tab.map": "Karte",
      "tab.more": "Fangbuch",
      "spot.select": "Platz w\xE4hlen",
      "spot.fromMap": "Auf Karte w\xE4hlen",
      "spot.main": "Halbinsel Au \xB7 Schiffsteg",
      "err.section": "Dieser Bereich konnte nicht geladen werden",
      "err.retry": "Erneut versuchen",
      "time.now": "gerade eben",
      "time.min": "vor {n} Min.",
      "time.hour": "vor {n} Std.",
      "time.day": "vor {n} Tagen",
      "day.today": "Heute",
      "day.tomorrow": "Morgen",
      "slot.sabah": "Fr\xFCh",
      "slot.ogle": "Mittag",
      "slot.os": "Nachmittag",
      "slot.aksam": "Abend",
      "slot.past": "Vorbei",
      "kind.MEASURED": "Messung",
      "kind.FORECAST": "Prognose",
      "kind.MODELLED": "Modell",
      "kind.DERIVED": "Berechnet",
      "kind.HEURISTIC": "Faustregel",
      "kind.HISTORICAL": "Verlauf",
      "kind.UNAVAILABLE": "Keine Daten",
      "src.live": "aktuell",
      "src.cached": "Zwischenspeicher",
      "src.error": "Fehler",
      "src.loading": "l\xE4dt",
      "lvl.iyi": "Gut",
      "lvl.orta": "Mittel",
      "lvl.kotu": "Schlecht",
      "lvl.yok": "Keine Daten",
      "score.veryGood": "Sehr gut",
      "score.good": "Gut",
      "score.ok": "Mittel",
      "score.weak": "Schwach",
      "score.blocked": "Nicht geeignet",
      "dayT.veryGood": "Sehr guter Tag",
      "dayT.good": "Guter Tag",
      "dayT.ok": "Mittelm\xE4ssiger Tag",
      "dayT.weak": "Schwacher Tag",
      "r.wind.calm": "Windstill",
      "r.wind.light": "Leicht",
      "r.wind.moderate": "M\xE4ssig",
      "r.wind.fresh": "Frisch",
      "r.wind.strong": "Sehr stark",
      "r.gust.ok": "Ruhig",
      "r.gust.care": "Achtung",
      "r.gust.hard": "Stark",
      "r.gust.danger": "Gef\xE4hrlich",
      "r.rain.dry": "Trocken",
      "r.rain.light": "Sehr leicht",
      "r.rain.rain": "Regnerisch",
      "r.rain.heavy": "Starker Regen",
      "r.press.falling": "Fallend",
      "r.press.steady": "Stabil",
      "r.press.rising": "Steigt schnell",
      "r.side.on": "vom See zum Ufer",
      "r.side.off": "vom Land auf den See",
      "r.side.cross": "seitlich zum Ufer",
      "r.noData": "Keine Daten",
      "dir.variable": "Keine Richtung (sehr schwach)",
      "dir.0": "Aus Nord",
      "dir.1": "Aus Nordnordost",
      "dir.2": "Aus Nordost",
      "dir.3": "Aus Ostnordost",
      "dir.4": "Aus Ost",
      "dir.5": "Aus Osts\xFCdost",
      "dir.6": "Aus S\xFCdost",
      "dir.7": "Aus S\xFCds\xFCdost",
      "dir.8": "Aus S\xFCd",
      "dir.9": "Aus S\xFCds\xFCdwest",
      "dir.10": "Aus S\xFCdwest",
      "dir.11": "Aus Wests\xFCdwest",
      "dir.12": "Aus West",
      "dir.13": "Aus Westnordwest",
      "dir.14": "Aus Nordwest",
      "dir.15": "Aus Nordnordwest",
      "face.0": "Nord",
      "face.1": "Nordnordost",
      "face.2": "Nordost",
      "face.3": "Ostnordost",
      "face.4": "Ost",
      "face.5": "Osts\xFCdost",
      "face.6": "S\xFCdost",
      "face.7": "S\xFCds\xFCdost",
      "face.8": "S\xFCd",
      "face.9": "S\xFCds\xFCdwest",
      "face.10": "S\xFCdwest",
      "face.11": "Wests\xFCdwest",
      "face.12": "West",
      "face.13": "Westnordwest",
      "face.14": "Nordwest",
      "face.15": "Nordnordwest",
      "wx.clear": "Klar",
      "wx.partly": "Teilweise bew\xF6lkt",
      "wx.cloud": "Bedeckt",
      "wx.fog": "Nebel",
      "wx.drizzle": "Nieselregen",
      "wx.rain": "Regen",
      "wx.snow": "Schnee",
      "wx.showers": "Schauer",
      "wx.snowShowers": "Schneeschauer",
      "wx.storm": "Gewitter",
      "wx.variable": "Wechselhaft",
      "wx.unknown": "Unbekannt",
      "q.wind": "Wind",
      "q.gust": "B\xF6en",
      "q.rain": "Niederschlag",
      "q.pressure": "Luftdruck",
      "q.air": "Luft",
      "q.water": "Wasser",
      "q.waterModel": "Wasser (Modell)",
      "q.feels": "gef\xFChlt {v}\xB0",
      "q.cloud": "Bew\xF6lkung {v}\xA0%",
      "q.time": "Zeit",
      "u.kmh": "km/h",
      "d.bestHour": "Beste Zeit {time} \xB7 {species}",
      "d.legend.good": "Gut",
      "d.legend.ok": "Mittel",
      "d.legend.weak": "Schwach",
      "d.legend.none": "Nicht geeignet / Nacht",
      "d.wxStrip": "Wetter nach Uhrzeit",
      "d.week": "10 Tage",
      "d.farNote": "Ferner Tag: nur das ECMWF-Modell, kann sich \xE4ndern, je n\xE4her der Tag r\xFCckt. Die Daten werden alle 10 Minuten neu geladen.",
      "d.farTag": "1 Modell",
      "d.hourly": "Tageszeiten",
      "d.bestTag": "Bester Tag",
      "d.statWind": "Wind, km/h",
      "d.statGust": "B\xF6en, km/h",
      "d.bySpecies": "Nach Fischart",
      "d.nowMeasured": "Messung {time} ({age}) \xB7 Station {station}, {km} km",
      "d.depth": "Tiefe vom Steg in den See",
      "d.sources": "Datenquellen und Aktualit\xE4t",
      "d.danger": "Um {time} wird {what} erwartet.",
      "d.dangerStorm": "ein Gewitter",
      "d.dangerGust": "gef\xE4hrliche B\xF6en ({v} km/h)",
      "d.best.great": "Am besten {ranges}",
      "d.best.good": "Gut: {ranges}",
      "d.best.none": "Kein eindeutig gutes Zeitfenster",
      "d.flag.storm": "Gewitterrisiko",
      "d.flag.gusty": "starke B\xF6en",
      "d.flag.rainy": "regnerisch",
      "d.and": " und ",
      "slot.bestAt": "Am besten: {species}, {time}",
      "slot.rain": "{p}\xA0% \xB7 {mm} mm",
      "slot.rainDry": "{p}\xA0%",
      "p.jetty": "Steg",
      "p.lake": "See",
      "p.light": "Leichte Rute (~30 m Wurf): Grund etwa {d} m",
      "p.heavy": "Schwerer Jig (~50 m Wurf): Grund etwa {d} m",
      "p.shallow": "Die ersten {m} m Flachwasser sind nicht vermessen (unter 5 m Tiefe).",
      "p.loading": "Tiefendaten werden geladen\u2026",
      "p.none": "F\xFCr diesen Platz gibt es kein Tiefenprofil.",
      "h.close": "Schliessen",
      "h.why": "{label} \u2014 warum?",
      "h.model": "Modell: {m} \xB7 Die Bewertung ist eine Faustregel, keine Fanggarantie.",
      "h.windIs": "Der Wind weht {side}.",
      "h.lastModel": "(letzter Modellwert)",
      "f.numbers": "St\xFCndliche Werte",
      "f.hideNumbers": "Werte ausblenden",
      "f.colorNote": "Farbe: gr\xFCn gut, gelb mittel, rot schlecht. Wind und B\xF6en in km/h, Niederschlag in mm/Std. Zeile antippen \u2192 Details zu dieser Stunde.",
      "f.models": "Welches Modell wird verwendet?",
      "f.hideModels": "Modellinfo ausblenden",
      "f.hours": "{n} Stunden",
      "f.noData": "keine Daten",
      "f.modelsNote": "Pro Stunde wird das genaueste verf\xFCgbare Modell verwendet: {list}.",
      "fi.goodHours": "Gute Zeiten: {ranges}",
      "fi.noGood": "F\xFCr diese Fischart keine eindeutig guten Zeiten.",
      "fi.peak": "H\xF6hepunkt {time}",
      "fi.note": "Farbbalken antippen \u2192 Erkl\xE4rung zu dieser Stunde. Die Bewertung ist eine Faustregel. Du hast {n} Eintr\xE4ge.",
      "fi.learnOn": "Die Bewertung ber\xFCcksichtigt jetzt auch deine eigenen F\xE4nge.",
      "fi.learnOff": "Ab 20 Eintr\xE4gen lernt die Bewertung aus deinen F\xE4ngen.",
      "fi.mine": "Aus deinem Fangbuch",
      "fi.insight": "{species}: die meisten F\xE4nge bei {wind} km/h Wind und am {slot} ({n} Eintr\xE4ge).",
      "fi.techniques": "Techniken f\xFCr {species}",
      "hb.early": "fr\xFChen Morgen",
      "hb.morning": "Morgen",
      "hb.noon": "Mittag",
      "hb.afternoon": "Nachmittag",
      "hb.evening": "Abend",
      "fx.safety": "Sicherheit",
      "fx.gust": "B\xF6en",
      "fx.hours": "Fangzeit",
      "fx.season": "Saison",
      "fx.wind": "Wind",
      "fx.onshore": "Auflandiger Wind",
      "fx.offshore": "Ablandiger Wind",
      "fx.cross": "Seitenwind",
      "fx.side": "Uferrichtung",
      "fx.waves": "Wellen",
      "fx.light": "Licht",
      "fx.pressure": "Luftdruck",
      "fx.water": "Wassertemperatur",
      "fx.wtrend": "Wassertrend",
      "fx.cloud": "Bew\xF6lkung",
      "fx.rain": "Niederschlag",
      "fx.depth": "Tiefe",
      "fx.personal": "Deine Eintr\xE4ge",
      "fx.closed": "Schonzeit",
      "fd.closed": "Diese Art hat in diesem See jetzt Schonzeit \u2014 Fang sofort schonend zur\xFCcksetzen.",
      "fd.protected": "Diese Art ist in diesem See ganzj\xE4hrig gesch\xFCtzt.",
      "fd.storm": "Gewitter erwartet \u2014 eine Karbonrute zieht Blitze an, verlasse das Ufer.",
      "fd.gustDanger": "B\xF6en {v} km/h \u2014 gef\xE4hrlich.",
      "fd.gustCare": "B\xF6en {v} km/h \u2014 Werfen und K\xF6derf\xFChrung schwierig.",
      "fd.hours": "Ausserhalb der erlaubten Fischereizeiten dieses Sees.",
      "fd.spawn": "M\xF6gliche Laichzeit \u2014 Fisch schonend behandeln, Zur\xFCcksetzen erw\xE4gen.",
      "fd.season.top": "Sehr gute Saison (Herbstfressphase).",
      "fd.season.good": "Gute Saison.",
      "fd.season.weak": "Schwache Saison \u2014 Fische stehen tief und sind tr\xE4ge.",
      "fd.season.mid": "Mittlere Saison.",
      "fd.wind.none": "Keine Winddaten.",
      "fd.wind.calm": "Windstill ({v} km/h) \u2014 angenehmes Werfen, klarer Grundkontakt.",
      "fd.wind.light": "Leichter Wind ({v} km/h) \u2014 gut.",
      "fd.wind.fresh": "Frischer Wind ({v} km/h) \u2014 Grundkontakt mit leichten K\xF6dern schwieriger.",
      "fd.wind.strong": "Sehr starker Wind ({v} km/h) \u2014 kaum Kontrolle.",
      "fd.onshore": "Der Wind weht vom See zum Ufer: Futterfische werden ans Ufer gedr\xFCckt.",
      "fd.onshoreStrong": "Starker auflandiger Wind: Wellen und Gischt, Vorsicht.",
      "fd.offshore": "Der Wind weht vom Land auf den See: das Uferwasser bleibt ruhig.",
      "fd.cross": "Seitenwind: leichte Abdrift, gut kontrollierbar.",
      "fd.side.unknown": "Uferrichtung unbekannt oder Wind sehr schwach.",
      "fd.waves": "Gesch\xE4tzte Welle ~{cm} cm ({km} km Anlauf \xFCber dem See) \u2014 leichte K\xF6der schwer zu f\xFChren.",
      "fd.light.twilight": "Morgen- oder Abendd\xE4mmerung \u2014 aktivste Zeit.",
      "fd.light.nightZander": "Dunkelheit \u2014 der Zander jagt.",
      "fd.light.night": "Dunkelheit \u2014 diese Art jagt auf Sicht, geringe Aktivit\xE4t.",
      "fd.light.bright": "Grelle Mittagssonne \u2014 der Zander zieht sich in die Tiefe zur\xFCck.",
      "fd.light.soft": "Bedeckter Tag \u2014 weiches Licht.",
      "fd.press.falling": "Luftdruck f\xE4llt ({v} hPa / 3 Std.) \u2014 Fressphase vor der Front.",
      "fd.press.rising": "Luftdruck steigt schnell (+{v} hPa / 3 Std.) \u2014 Ruhe nach der Front.",
      "fd.press.post": "+{v} hPa in 24 Std. \u2014 nach einer Front.",
      "fd.press.steady": "Stabiler Luftdruck.",
      "fd.water.ok": "{v} \xB0C (Modell) \u2014 passend.",
      "fd.water.out": "{v} \xB0C (Modell) \u2014 ausserhalb des bevorzugten Bereichs {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Keine Wassertemperatur verf\xFCgbar.",
      "fd.wtrend.cool": "Das Wasser k\xFChlt ab ({v} \xB0C/Tag).",
      "fd.wtrend.warm": "Das Wasser erw\xE4rmt sich (+{v} \xB0C/Tag).",
      "fd.cloud": "Bedeckter Himmel ({v}\xA0%).",
      "fd.rain.mod": "Anhaltender Regen {v} mm/h \u2014 K\xF6derkontrolle und Ausharren am Ufer schwieriger.",
      "fd.rain.shower": "Schauer: labile Luft, pl\xF6tzliche B\xF6en m\xF6glich.",
      "fd.rain.risk": "Regenwahrscheinlichkeit {v}\xA0%.",
      "fd.rain.heavy": "Starker Niederschlag {v} mm/h \u2014 schlecht f\xFCrs Uferfischen.",
      "fd.rain.light": "Leichter Regen {v} mm/h \u2014 st\xF6rt den Biss kaum.",
      "fd.depth.none": "In Wurfweite kein vermessenes Wasser tiefer als 5 m.",
      "fd.depth.pike": "In Wurfweite ~{v} m \u2014 der Hecht nutzt auch die Kante.",
      "fd.depth.drop": "In Wurfweite ~{v} m \u2014 Vorteil durch die Abbruchkante.",
      "fd.personal.pos": "Bei \xE4hnlichen Bedingungen hast du oft gefangen.",
      "fd.personal.neg": "Bei diesen Bedingungen hast du wenige Eintr\xE4ge.",
      "m.layerMap": "Karte",
      "m.layerAir": "Luftbild",
      "m.layerDepth": "Tiefe (Farbe + 10-m-Linien)",
      "m.layerHill": "Seegrund-Relief",
      "m.picked": "Gew\xE4hlter Punkt",
      "m.checking": "Kanton wird gepr\xFCft\u2026",
      "m.namePh": "Name des Platzes (z. B. Stegende)",
      "m.save": "Als Platz speichern",
      "m.added": "Gespeichert und ausgew\xE4hlt.",
      "m.spotN": "Platz {n}",
      "m.saved": "Gespeicherte Pl\xE4tze",
      "m.delete": "L\xF6schen",
      "m.about": "\xDCber die Tiefendaten",
      "m.locating": "Standort wird ermittelt\u2026",
      "m.noGeo": "Standort wird nicht unterst\xFCtzt.",
      "m.geoAcc": "\xB1{m} m Genauigkeit (der Standort bleibt auf dem Ger\xE4t).",
      "m.geoErr": "Standort nicht verf\xFCgbar: {e}",
      "m.main": "Steg Au",
      "qc.button": "Fang",
      "qc.saved": "{species} gespeichert \u2014 Foto und L\xE4nge kannst du unter Fangbuch \u203A Verlauf erg\xE4nzen.",
      "qc.failed": "Speichern fehlgeschlagen: {e}",
      "sp.Egli": "Egli",
      "sp.Zander": "Zander",
      "sp.Hecht": "Hecht",
      "sp.Forelle": "Forelle",
      "sp.Felchen": "Felchen",
      "sp.Seesaibling": "Seesaibling",
      "sp.\xC4sche": "\xC4sche",
      "sp.Di\u011Fer": "Andere",
      "mo.journal": "F\xE4nge",
      "mo.notify": "Mitteilungen",
      "mo.guide": "Werte",
      "mo.rules": "Regeln",
      "mo.tackle": "Ausr\xFCstung",
      "mo.reliability": "Zuverl\xE4ssigkeit",
      "mo.sources": "Quellen",
      "j.new": "Neu",
      "j.history": "Verlauf",
      "j.stats": "Statistik",
      "j.count": "Anzahl",
      "j.length": "L\xE4nge (cm)",
      "j.weight": "Gewicht (g)",
      "j.technique": "Technik (Dropshot, Jig\u2026)",
      "j.bait": "K\xF6der / Farbe / Gewicht",
      "j.note": "Notiz",
      "j.when": "Zeitpunkt (leer = jetzt)",
      "j.photo": "Foto hinzuf\xFCgen",
      "j.save": "Speichern",
      "j.autoNote": "Wetter, Wind, Luftdruck und Wassertemperatur werden automatisch aus den Werten dieser Stunde \xFCbernommen. Alles bleibt nur auf diesem Ger\xE4t.",
      "j.all": "Alle",
      "j.total": "Fische gesamt",
      "j.days": "Tage",
      "j.bySpecies": "Nach Fischart",
      "j.byMonth": "Nach Monat",
      "j.biggest": "Gr\xF6sster Fisch",
      "j.biggestLen": "gr\xF6sster {cm} cm",
      "j.export": "Exportieren (JSON)",
      "j.fish": "{n} Fische",
      "j.delete": "L\xF6schen",
      "j.confirm": "Ja, l\xF6schen",
      "j.cancel": "Abbrechen",
      "j.saveFail": "Speichern fehlgeschlagen: {e}",
      "n.title": "Mitteilungen",
      "n.homescreen": "F\xFCr Mitteilungen auf dem iPhone: Safari \u2192 Teilen \u2192 Zum Home-Bildschirm, dann die App vom Home-Bildschirm \xF6ffnen.",
      "n.unsupported": "Dieses Ger\xE4t unterst\xFCtzt kein Web Push (iOS 16.4 oder neuer n\xF6tig).",
      "n.storm": "Gewitter- und Sturmb\xF6enwarnung (12 Stunden im Voraus)",
      "n.daily": "Jeden Abend um 19:00 \u2014 beste Zeit f\xFCr morgen",
      "n.enable": "Mitteilungen aktivieren",
      "n.test": "Test senden",
      "n.disable": "Deaktivieren",
      "n.on": "Aktiviert \u2713",
      "n.off": "Deaktiviert.",
      "n.testOk": "Testmitteilung gesendet \u2713",
      "n.testFail": "Test fehlgeschlagen.",
      "n.note": "Die Warnungen gelten f\xFCr den Hauptplatz Au. Die Sturmwarnung ist eine Regel der App, keine offizielle Warnung.",
      "n.denied": "Keine Berechtigung f\xFCr Mitteilungen (iPhone-Einstellungen \u2192 Mitteilungen \u2192 Bisszyt).",
      "n.noDevice": "Dieses Ger\xE4t bzw. dieser Browser unterst\xFCtzt keine Mitteilungen.",
      "n.server": "Registrierung auf dem Server fehlgeschlagen (HTTP {s}).",
      "g.title": "Was bedeuten die Werte?",
      "g.wind": "Wind 0\u201315 km/h ist gut (auch windstill): angenehmes Werfen, klarer Grundkontakt. 15\u201322 mittel, \xFCber 22 schlecht.",
      "g.gust": "B\xF6en unter 30 ruhig, 30\u201340 Achtung, \xFCber 40 schlecht, \xFCber 55 gef\xE4hrlich.",
      "g.dir": "Richtung = woher der Wind kommt; der Pfeil zeigt, wohin er weht. Auflandiger Wind dr\xFCckt Futterfische zum Steg.",
      "g.rain": "Niederschlag: unter 0,5 mm pro Stunde praktisch trocken, \xFCber 2 mm stark.",
      "g.press": "Luftdruck: stabil oder langsam fallend ist gut; ein Anstieg von mehr als 2 hPa in 3 Stunden (nach einer Front) ist schlecht.",
      "g.ownRules": "Diese Grenzen sind Faustregeln der App, keine offiziellen Werte.",
      "g.water": "Wassertemperatur (bevorzugt je Fischart)",
      "g.colors": "Farben der Bewertung",
      "g.colorsText": "70 und mehr gut (ab 80 sehr gut) \xB7 55\u201369 mittel \xB7 unter 55 schwach \xB7 grau: Nacht, ausserhalb der Fangzeit oder Gewitter",
      "g.pressRow": "stabil / fallend",
      "g.pressBad": "steigt schnell",
      "push.stormTitle": "Au: Sturmwarnung",
      "push.storm": "{what}, um etwa {hour}:00 Uhr.",
      "push.thunder": "Gewitter",
      "push.gust": "Gef\xE4hrliche B\xF6en {v} km/h",
      "push.dailyTitle": "Morgen in Au",
      "push.daily": "Morgen am besten: gegen {hour}:00 Uhr, {species} \u2014 {label} ({score}).",
      "push.test": "Mitteilungen funktionieren \u2713",
      "bite.tackleFor": "Montage: {species}",
      "bite.title": "Was beisst hier?",
      "bite.at": "f\xFCr {time}",
      "bite.rodYours": "Deine Rute: {rod}",
      "bite.rodGeneric": "Empfohlene Rute: {range} g Wurfgewicht",
      "bite.why": "Warum diese Montage?",
      "bite.others": "Weitere Arten",
      "leg.open": "Offen",
      "leg.closed": "Schonzeit ({from}\u2013{to})",
      "leg.protected": "Ganzj\xE4hrig gesch\xFCtzt",
      "leg.min": "mind. {cm} cm",
      "leg.limit": "{n} pro Tag",
      "leg.noLimit": "keine Tagesgrenze",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Nat\xFCrliche Farben (gr\xFCn, braun, silber)",
      "adv.c.bright": "Grelle Farben (chartreuse, orange, weiss)",
      "adv.c.dark": "Dunkle oder UV-Farben (schwarz, violett, UV)",
      "adv.s.slow": "Sehr langsam f\xFChren, lange Pausen",
      "adv.s.normal": "Normales Tempo, kurze Pausen",
      "adv.s.fast": "Schneller und lebhafter f\xFChren",
      "adv.l.steel": "Stahl- oder Titanvorfach (mind. 7 kg) zwingend",
      "adv.l.fluoroZ": "Fluorocarbon-Vorfach 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Fluorocarbon-Vorfach 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m Tiefe in Wurfweite: schwerer, um den Grund zu erreichen.",
      "adv.r.wind": "Wind {w} km/h: schwerer gegen Schnurbogen.",
      "adv.r.calm": "Windstill: leichter und nat\xFCrlicher pr\xE4sentieren.",
      "adv.r.dark": "Dunkelheit: eine dunkle Silhouette ist besser sichtbar.",
      "adv.r.lowlight": "Wenig Licht oder tr\xFCbes Wasser: grelle Farben fallen auf.",
      "adv.r.clear": "Hell und klar: nat\xFCrliche Farben wirken unauff\xE4lliger.",
      "q.leader": "Vorfach",
      "q.colour": "Farbe",
      "q.speed": "F\xFChrung",
      "q.weight": "Gewicht",
      "sg.title": "Fische im See",
      "sg.lake": "See",
      "sg.where": "Wo?",
      "sg.how": "Wie fangen?",
      "sg.bait": "K\xF6der und Montage",
      "sg.best": "Beste Zeit",
      "sg.rules": "Regel Z\xFCrichsee",
      "sg.catch": "Angelfang 2024: Z\xFCrichsee {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Quelle: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, Jahresbericht 2024.",
      "sg.general": "Die Hinweise beruhen auf allgemeiner Angelerfahrung (Faustregeln), ohne Gew\xE4hr.",
      "sg.photo": "Foto: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Details",
      "sg.egli.where": "Ufernahe Steinpackungen, Stegpf\xE4hle und Krautkanten; im Winter tiefer (10\u201330 m).",
      "sg.egli.how": "Kleiner Jig, Dropshot oder kleiner L\xF6ffel in Grundn\xE4he mit kurzen Spr\xFCngen.",
      "sg.egli.bait": "5\u20137 cm Shad oder Wurm; 5\u201314 g; Fluorocarbon-Vorfach 0,20\u20130,25 mm.",
      "sg.egli.best": "Herbst (September\u2013November), Morgen- und Abendd\xE4mmerung.",
      "sg.zander.where": "Tiefe Abbruchkanten und Grundstrukturen, tags\xFCber 10\u201325 m; in der D\xE4mmerung und nachts flacher.",
      "sg.zander.how": "Schwerer Jig, Faulenzen am Grund; der Biss kommt meist in der Absinkphase.",
      "sg.zander.bait": "10\u201312 cm Shad, Jigkopf 14\u201328 g; Fluorocarbon-Vorfach 0,28\u20130,30 mm.",
      "sg.zander.best": "Herbst; D\xE4mmerung sowie bew\xF6lkte, windige Tage.",
      "sg.hecht.where": "Kraut- und Schilfkanten, Stege, \xDCberg\xE4nge vom Flachen ins Tiefe.",
      "sg.hecht.how": "Spinner, Blinker, Jerkbait oder grosser Shad mit wechselndem Tempo.",
      "sg.hecht.bait": "K\xF6der 10\u201320 cm, 15\u201340 g; Stahl- oder Titanvorfach zwingend.",
      "sg.hecht.best": "Herbst und Fr\xFChwinter; den ganzen Tag, besonders bei Bew\xF6lkung.",
      "sg.forelle.where": "Im Freiwasser nahe Futterfischschw\xE4rmen, in k\xFChlen tiefen Schichten; im Fr\xFChling oberfl\xE4chennah.",
      "sg.forelle.how": "Vom Ufer mit weiten W\xFCrfen, L\xF6ffel oder Wobbler; meist wird vom Boot geschleppt.",
      "sg.forelle.bait": "L\xF6ffel 10\u201325 g, schlanker Wobbler; Fluorocarbon-Vorfach 0,25\u20130,30 mm.",
      "sg.forelle.best": "Fr\xFChling (ausserhalb der Schonzeit); k\xFChle, bew\xF6lkte Tage.",
      "sg.felchen.where": "Im Freiwasser, je nach Saison in 5\u201340 m Tiefe; zeitweise an der Oberfl\xE4che beim Insektenfressen.",
      "sg.felchen.how": "Meist vom Boot vertikal mit der Hegene (Nymphenmontage); vom Ufer schwierig.",
      "sg.felchen.bait": "Kleine Nymphen, feine Schnur 0,12\u20130,16 mm, sensible Spitze.",
      "sg.felchen.best": "Fr\xFChling und Sommer; ruhige, windstille Tage.",
      "sg.seesaibling.where": "Kaltes, tiefes Wasser, meist unter 20 m.",
      "sg.seesaibling.how": "Tiefes Vertikalfischen oder Schleppen; vom Ufer selten.",
      "sg.seesaibling.bait": "Kleiner L\xF6ffel, Pilker oder Nymphe; feines Ger\xE4t.",
      "sg.seesaibling.best": "Sp\xE4twinter und Fr\xFChling (ausserhalb der Schonzeit).",
      "sg.aesche.where": "Str\xF6mende, saubere und kalte Gew\xE4sser; im See selten.",
      "sg.aesche.how": "Im Z\xFCrichsee ganzj\xE4hrig gesch\xFCtzt \u2014 sofort und schonend zur\xFCcksetzen.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Zu Favoriten",
      "fav.remove": "Aus Favoriten entfernen",
      "fav.title": "Favoriten",
      "fav.here": "Du bist hier",
      "m.nearYou": "N\xE4chster gespeicherter Platz: {name} ({d} m)",
      "m.follow": "Meinem Standort folgen",
      "tab.guide": "Fischf\xFChrer",
      "fi.tabHours": "Tag f\xFCr Tag",
      "leg.unknown": "F\xFCr diesen See keine Regel angegeben",
      "leg.lakeNone": "Dieser Platz liegt an keinem unterst\xFCtzten See (Z\xFCrichsee, Obersee, Zugersee).",
      "leg.noteLake": "Regeln {lake} ({stand}). An anderen Seen gelten andere Regeln.",
      "leg.limitNA": "Tagesgrenze im Dokument nicht angegeben",
      "sp.Tr\xFCsche": "Tr\xFCsche",
      "sp.Rotauge": "Rotauge",
      "sp.Rotfeder": "Rotfeder",
      "sp.Brachsmen": "Brachsmen",
      "sp.Schleie": "Schleie",
      "sp.Karpfen": "Karpfen",
      "sp.Alet": "Alet",
      "sp.Hasel": "Hasel",
      "sp.Laube": "Laube",
      "sp.Kaulbarsch": "Kaulbarsch",
      "sp.Wels": "Wels",
      "sp.Barbe": "Barbe",
      "sp.Sonnenbarsch": "Sonnenbarsch",
      "sg.truesche.where": "Tiefer, kalter Grund; im Winter n\xE4her am Ufer.",
      "sg.truesche.how": "Nachts mit Grundmontage, Wurm oder Fischfetzen.",
      "sg.truesche.best": "Winter (Dezember\u2013Februar), nachts.",
      "sg.rotauge.where": "In Schw\xE4rmen nahe am Ufer, an Krautkanten und Stegen.",
      "sg.rotauge.how": "Posenmontage mit kleinem Haken, Made, Brot oder Mais.",
      "sg.rotauge.best": "Fr\xFChling und Herbst, den ganzen Tag.",
      "sg.rotfeder.where": "Flache, bewachsene und sonnige Uferzonen, oberfl\xE4chennah.",
      "sg.rotfeder.how": "Leichte Pose, Brot oder Made an der Oberfl\xE4che.",
      "sg.rotfeder.best": "Sommer, warme ruhige Tage.",
      "sg.brachsmen.where": "Tiefere Fl\xE4chen mit weichem Grund.",
      "sg.brachsmen.how": "Feeder- oder Grundmontage mit Futter; Wurm, Made, Mais.",
      "sg.brachsmen.best": "Sp\xE4tsommer und Herbst, abends und nachts.",
      "sg.schleie.where": "Schilf und Kraut, flache schlammige Bereiche.",
      "sg.schleie.how": "Pose knapp \xFCber Grund; Wurm oder Mais.",
      "sg.schleie.best": "Fr\xFChsommer, sehr fr\xFCh am Morgen.",
      "sg.karpfen.where": "Flache, sich erw\xE4rmende Buchten und Krautkanten.",
      "sg.karpfen.how": "Grundmontage (Haarmontage), Mais oder Boilie; Geduld.",
      "sg.karpfen.best": "Mai\u2013September, warme N\xE4chte.",
      "sg.alet.where": "Uferbauten, Stege und Bachm\xFCndungen.",
      "sg.alet.how": "Pose mit Brot oder kleiner Spinner.",
      "sg.alet.best": "Fr\xFChling bis Herbst.",
      "sg.hasel.where": "Ufernah in str\xF6menden oder bewegten Bereichen.",
      "sg.hasel.how": "Feine Posenmontage, Made.",
      "sg.hasel.best": "Fr\xFChling und Herbst.",
      "sg.laube.where": "Grosse Schw\xE4rme an der Oberfl\xE4che, rund um Stege.",
      "sg.laube.how": "Sehr leichte Pose, kleiner Haken, Made; auch als K\xF6derfisch.",
      "sg.laube.best": "Sommer, den ganzen Tag.",
      "sg.kaulbarsch.where": "Grund, Steine und Stegpf\xE4hle; zusammen mit Egli.",
      "sg.kaulbarsch.how": "Kleiner Dropshot oder Wurm an der Pose.",
      "sg.kaulbarsch.best": "Ganzj\xE4hrig, besonders im Herbst.",
      "sg.wels.where": "Tiefe L\xF6cher, Hafen- und Bauwerksbereiche.",
      "sg.wels.how": "Schweres Ger\xE4t; toter K\xF6derfisch oder grosser Grundk\xF6der; starke Schnur.",
      "sg.wels.best": "Sommern\xE4chte.",
      "sg.barbe.where": "Str\xF6mung, kiesiger Grund; vor allem Bachm\xFCndungen (Obersee).",
      "sg.barbe.how": "Grundmontage; Wurm oder K\xE4se.",
      "sg.barbe.best": "Sommer, abends.",
      "sg.sonnenbarsch.where": "Flaches, warmes und bewachsenes Ufer.",
      "sg.sonnenbarsch.how": "Kleine Pose und Wurm.",
      "sg.sonnenbarsch.best": "Sommer.",
      "sg.present": "Im See nachgewiesene Arten",
      "sg.minor": "Weitere nachgewiesene, f\xFCr Angler unbedeutende Arten: {list}",
      "sg.noRule": "In dieser Quelle keine eigene Regel f\xFCr die Art",
      "sg.rigs": "Passende Montagen",
      "sg.fish": "Fische",
      "sg.tackle": "Montagen",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Gummifisch (Shad) auf einem Bleikopfhaken. Wird am Grund gejiggt.",
      "rig.jig.use": "5\u201328 g; kleiner Shad f\xFCr Egli, grosser f\xFCr Zander/Hecht.",
      "rig.dropshot.name": "Dropshot",
      "rig.dropshot.what": "Blei ganz unten, Haken 20\u201360 cm dar\xFCber; der K\xF6der zittert knapp \xFCber dem Grund.",
      "rig.dropshot.use": "7\u201320 g Blei, 5\u201310 cm Softbait.",
      "rig.carolina.name": "Carolina-Rig",
      "rig.carolina.what": "Laufblei, Perle und Wirbel; das lange Vorfach l\xE4sst den K\xF6der frei spielen.",
      "rig.carolina.use": "10\u201325 g, Vorfach 60\u2013100 cm; gut bei frischem Wind.",
      "rig.texas.name": "Texas-Rig",
      "rig.texas.what": "Patronenblei direkt vor dem K\xF6der, Hakenspitze im K\xF6der versteckt; h\xE4ngerfrei.",
      "rig.texas.use": "7\u201314 g; zwischen Steinen und Kraut.",
      "rig.spinner.name": "Spinner / Blinker",
      "rig.spinner.what": "Rotierender oder taumelnder Metallk\xF6der; lockt mit Druckwellen und Glanz.",
      "rig.spinner.use": "5\u201330 g; gleichm\xE4ssig oder mit Pausen f\xFChren.",
      "rig.wobbler.name": "Wobbler / Jerkbait",
      "rig.wobbler.what": "Harter, schwimmender oder sinkender Fischimitat; die Tauchschaufel bestimmt die Tiefe.",
      "rig.wobbler.use": "7\u201315 cm; beim Hecht mit Stahlvorfach.",
      "rig.pose.name": "Posenmontage",
      "rig.pose.what": "Die Pose h\xE4lt den K\xF6der in der gew\xFCnschten Tiefe und zeigt den Biss an.",
      "rig.pose.use": "Feine Schnur, kleiner Haken; Made, Wurm, Brot, Mais.",
      "rig.grund.name": "Grundmontage / Feeder",
      "rig.grund.what": "Blei oder Futterkorb liegt am Grund, der K\xF6der wartet am Boden.",
      "rig.grund.use": "Brachsmen, Karpfen, Tr\xFCsche, Barbe; mit Anf\xFCttern.",
      "rig.hegene.name": "Hegene",
      "rig.hegene.what": "Mehrere kleine Nymphen an einer Schnur; wird vertikal langsam gef\xFChrt.",
      "rig.hegene.use": "Felchen und Seesaibling; meist vom Boot.",
      "rig.koederfisch.name": "K\xF6derfisch",
      "rig.koederfisch.what": "Toter K\xF6derfisch an Pose oder Grundmontage; f\xFCr Raubfische.",
      "rig.koederfisch.use": "Hecht, Zander, Wels; Stahlvorfach (Hecht).",
      "tg.label": "Zielfisch",
      "tg.all": "Alle",
      "why.title": "Warum?",
      "why.best": "Beste Zeit f\xFCr {species} um {time}: ",
      "why.minus": "Dagegen: ",
      "pot.go": "Diesen Platz w\xE4hlen",
      "pot.calc": "Wird berechnet\u2026",
      "rng.wind": "gut 0\u201315",
      "rng.gust": "gut < 30",
      "rng.rain": "gut < 0,5 mm/h",
      "rng.water": "gut {lo}\u2013{hi} \xB0C",
      "jr.quick": "Schnell erfassen",
      "jr.quickHint": "Fischart antippen \u2014 Zeit, Ort und Wetter werden automatisch gespeichert.",
      "jr.edit": "Bearbeiten",
      "jr.save": "\xC4nderungen speichern",
      "jr.added": "{species} gespeichert.",
      "jr.details": "Details erg\xE4nzen",
      "jr.rod": "Rute",
      "jr.rodNone": "Nicht gew\xE4hlt",
      "jr.myRods": "Meine Ausr\xFCstung",
      "jr.rodAdd": "Ausr\xFCstung hinzuf\xFCgen",
      "jr.rodName": "Name (z. B. Spinn 2,40 m 10\u201330 g)",
      "jr.rodHint": "Optional: Mit deiner Ausr\xFCstung siehst du, womit du was gefangen hast.",
      "jr.photoRemove": "Foto entfernen",
      "jr.empty": "Noch keine Eintr\xE4ge. Tippe oben auf eine Fischart, um deinen ersten Fang zu speichern.",
      "jr.byRod": "Nach Rute",
      "hl.ok": "Datenpr\xFCfung: alle {n} Pr\xFCfungen bestanden",
      "hl.warn": "Datenpr\xFCfung: {n} Warnung(en) \u2014 betroffene Werte mit Vorsicht verwenden",
      "hl.what": "Bei jedem Datenabruf werden Werte auf plausible Bereiche, Aktualit\xE4t und \xDCbereinstimmung von Prognose und Messung gepr\xFCft; ung\xFCltige Werte werden verworfen. Der Server pr\xFCft zus\xE4tzlich st\xFCndlich.",
      "hl.device": "Pr\xFCfungen auf diesem Ger\xE4t",
      "hl.server": "Server-Pr\xFCfung",
      "hl.serverNA": "Noch keine Server-Pr\xFCfung vorhanden.",
      "hl.title": "Datenpr\xFCfung",
      "fd.gustFeel": "B\xF6en {v} km/h \u2014 die Schnur bl\xE4ht sich, Bisse sind schwer zu sp\xFCren.",
      "fd.waves.high": "Gesch\xE4tzte Welle ~{cm} cm ({km} km offenes Wasser) \u2014 vom Ufer mit leichtem Ger\xE4t schwierig.",
      "fd.onshoreNeutral": "Auflandiger Wind; bei mehr Welle geht der Vorteil verloren.",
      "jr.blank": "Heute nichts gefangen",
      "jr.blankHours": "Wie viele Stunden?",
      "jr.blankSaved": "Schneidertag gespeichert ({h} h).",
      "jr.blankWhy": "Auch Tage ohne Fang erfassen: so lernt die App, welche Bedingungen nicht funktionieren.",
      "jr.official": "Dieses Fangbuch liegt nur auf diesem Ger\xE4t und ersetzt die amtliche Fangstatistik des Kantons nicht. Verlangt der Kanton eine Fangmeldung, mach sie zus\xE4tzlich auf dem offiziellen Weg.",
      "jr.officialApp": "Offizielle App des Kantons",
      "jr.noFish": "Kein Fang",
      "jr.hours": "{h} h",
      "m.layerOsm": "Stege & Angelpl\xE4tze (OSM)",
      "m.osmFishing": "Angelplatz (OSM)",
      "m.osmPier": "Steg (OSM)",
      "m.outsideCH": "Dieser Punkt liegt offenbar ausserhalb der Schweiz.",
      "m.autoName": "Ufer {lake}",
      "m.geoDenied": "Standortzugriff nicht erlaubt. iPhone: Einstellungen \u203A Datenschutz \u203A Ortungsdienste \u203A Safari \u203A \xABBeim Verwenden der App\xBB.",
      "m.searchPh": "Ort oder See suchen (z. B. Spiez, Thunersee)",
      "m.noResult": "Keine Treffer.",
      "m.canton": "Kanton {c}",
      "m.depthHere": "Tiefe (swissBATHY3D)",
      "m.noDepthHere": "hier kein Messwert (Land oder unter 5 m)",
      "m.onWater": "Dieser Punkt liegt auf dem See, {m} m vom Ufer. Beim Speichern wird er ans n\xE4chste Ufer gesetzt.",
      "m.addedSnapped": "Hinzugef\xFCgt und gew\xE4hlt. Punkt ans n\xE4chste Ufer verschoben ({m} m).",
      "m.noDepthShort": "keine Tiefenkarte",
      "m.resolving": "Datenquellen f\xFCr diesen Punkt werden gepr\xFCft\u2026",
      "m.notLake": "Dieser Punkt liegt nicht innerhalb 600 m eines Sees. Die Wetterprognose funktioniert; Wasser, Tiefe und Regeln gibt es hier nicht (Fliessgew\xE4sser noch nicht unterst\xFCtzt).",
      "m.hintCH": "Tippe auf die Karte, suche einen Ort oder nutze deinen Standort. Pl\xE4tze in der ganzen Schweiz speicherbar; f\xFCr jeden Platz siehst du, welche Daten verf\xFCgbar sind.",
      "m.aboutCH": "Seegrenzen: BAFU/swisstopo VECTOR25. Tiefe: swisstopo swissBATHY3D (22 vermessene Seen, nur ab ~5 m). Wassertemperatur: Eawag Alplakes (3D- oder 1D-Modell). Pegel: BAFU. Windmessung: n\xE4chste MeteoSchweiz-Station.",
      "m.osmNote": "Orange Punkte sind OpenStreetMap-Communitydaten (Stege, Angelpl\xE4tze). Zugang und Fischereierlaubnis sind nicht gepr\xFCft \u2014 vor Ort kontrollieren.",
      "rg.lake": "See",
      "rg.max": "max. {m} m tief",
      "rg.noLake": "Kein See in der N\xE4he",
      "rg.forecast": "Wetterprognose",
      "rg.forecastV": "MeteoSchweiz ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Windmessung",
      "rg.windV": "Station {name} \xB7 {km} km",
      "rg.windNone": "Keine Station im Umkreis von 30 km \u2014 nur Prognose",
      "rg.water": "Wassertemperatur",
      "rg.water3d": "Eawag 3D-Modell (punktgenau)",
      "rg.water1d": "Eawag 1D-Modell (Seemittel)",
      "rg.waterNone": "Kein Modell f\xFCr diesen See",
      "rg.level": "Seepegel",
      "rg.levelV": "BAFU-Messung \xB7 {name}",
      "rg.levelNominal": "Keine Messung \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Tiefenkarte",
      "rg.depthYes": "swissBATHY3D vorhanden",
      "rg.depthNo": "Keine gemessene Tiefe f\xFCr diesen Punkt",
      "rg.shore": "Uferausrichtung",
      "rg.shoreV": "Blick auf den See {deg}\xB0 (aus Seegrenze)",
      "rg.rules": "Fischereiregeln",
      "rg.rulesYes": "Aus Quelle gepr\xFCft ({stand})",
      "rg.rulesNo": "In der App noch nicht gepr\xFCft \u2014 kantonale Vorschriften beachten",
      "bs.title": "Beste Uferpl\xE4tze an diesem See",
      "bs.pier": "Steg",
      "bs.shore": "Ufer {lake}",
      "bs.shoreShort": "Ufer",
      "bs.depth": "{d} m in Wurfweite",
      "bs.faces": "Blick nach {dir}",
      "bs.none": "F\xFCr diese Stunde konnte kein geeigneter Uferplatz berechnet werden.",
      "bs.note": "F\xFCr die gew\xE4hlte Stunde berechnet: Uferausrichtung und Windanlauf \xFCber dem See (Welle) aus der Seegrenze, swissBATHY3D-Tiefe wo vorhanden, Wetterprognose. Stege stammen aus OpenStreetMap. Zugang, Privatgrund, Schutzgebiete und Angelerlaubnis auf Stegen sind nicht gepr\xFCft \u2014 vor Ort kontrollieren.",
      "cp.0": "Nord",
      "cp.1": "Nordost",
      "cp.2": "Ost",
      "cp.3": "S\xFCdost",
      "cp.4": "S\xFCd",
      "cp.5": "S\xFCdwest",
      "cp.6": "West",
      "cp.7": "Nordwest",
      "lr.conflict": "Quellen widersprechen sich",
      "lr.closedNow": "Jetzt Schonzeit",
      "lr.noMin": "kein Mindestmass",
      "lr.noClosed": "keine Schonzeit",
      "lr.perDay": "{n} pro Tag",
      "lr.noLimit": "keine Tagesbeschr\xE4nkung",
      "lr.source": "Amtliche Quelle",
      "lr.notes": "Quellennotizen (Originaltext)",
      "lr.notesHint": "Zitate aus dem amtlichen Text und Recherchenotizen; teils Englisch, nicht \xFCbersetzt.",
      "lr.hAny": "Laut Quelle keine Zeitbeschr\xE4nkung",
      "lr.hWindow": "Sommerzeit {s1}\u2013{s2} \xB7 Winterzeit {w1}\u2013{w2} erlaubt",
      "lr.hSun": "{b} Min. vor Sonnenaufgang bis {a} Min. nach Sonnenuntergang",
      "lr.hSun0": "Von Sonnenaufgang bis Sonnenuntergang",
      "lr.hBan": "{f}\u2013{to}: {a}\u2013{b} verboten",
      "lr.hBanAll": "Ganzj\xE4hrig {a}\u2013{b} verboten",
      "lr.hours": "Fangzeiten",
      "lr.hoursNA": "F\xFCr diesen See wurde keine Zeitregel in der Quelle gefunden.",
      "lr.hoursApp": "die App markiert diese Zeiten als \xABnicht erlaubt\xBB",
      "lr.free": "Ohne Patent vom Ufer",
      "lr.freeYes": "Frei (mit Auflagen)",
      "lr.freeNo": "Patent n\xF6tig",
      "lr.freeNA": "Nicht gepr\xFCft",
      "lr.patent": "Patent",
      "lr.buy": "Amtliche Bezugsseite",
      "lr.sanaYes": "N\xF6tig",
      "lr.sanaNo": "Nicht n\xF6tig",
      "lr.sanaNA": "Je nach Patent / nicht gepr\xFCft",
      "lr.gear": "Ger\xE4teregeln",
      "lr.open": "Offene Punkte ({n})",
      "lr.sources": "Quellen ({n})",
      "lr.disclaimer": "Werte aus amtlichen Texten mit Quellenangabe (Recherche 04.11.2026). Verbindlich ist immer der aktuelle Text des Kantons; Schon- und Sperrgebiete (Karten) sind hier nicht enthalten.",
      "lr.notInApp": "F\xFCr {lake} sind die Regeln in der App noch nicht gepr\xFCft. Vor dem Fischen die Fischereiseite des Kantons lesen.",
      "lr.noLakeHere": "Der gew\xE4hlte Platz liegt an keinem See.",
      "lr.federal": "Bundesrecht (ganze Schweiz)",
      "lr.federalText": "VBGF: Aal und Nase d\xFCrfen nicht gefangen werden. SaNa (Sachkunde-Nachweis) f\xFCr Jahrespatente Pflicht. Lebende K\xF6derfische nur wo der Kanton es erlaubt; Widerhaken nur f\xFCr SaNa-Inhaber und nur wo der Kanton es erlaubt. Mindestmasse: Forelle 35 cm (gr\xF6ssere Seen unter 800 m, sonst 22), Seesaibling 22, Felchen 25, \xC4sche 28 cm \u2014 Kantone d\xFCrfen strenger sein.",
      "leg.lakeNoneCH": "F\xFCr diesen Platz gibt es in der App keine gepr\xFCften Regeln \u2014 kantonale Vorschriften beachten.",
      "sg.presentSrc": "In diesem See dokumentierte Arten ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Artenliste f\xFCr diesen See nicht gepr\xFCft. Gezeigt werden Arten, die in den kantonalen Regeln vorkommen \u2014 das heisst nicht, dass sie im See vorkommen.",
      "sg.notCaught": "in der Erhebung nicht gefangen",
      "sg.rulesFrom": "Regeln: {lake} ({stand}). Details und Quellen: {path}.",
      "w.title": "Wissen, wann sie beissen.",
      "w.lead": "St\xFCndliche Einsch\xE4tzung f\xFCr dein Seeufer in der Schweiz \u2014 mit amtlichen Daten und Quellen.",
      "w.b1": "Zeitfenster: Wind, B\xF6en, Welle, Regen, Licht und Druck zusammen bewertet",
      "w.b2": "Messwerte: n\xE4chste MeteoSchweiz-Station, BAFU-Seepegel, Eawag-Wassertemperatur",
      "w.b3": "Tiefenkarte (swissBATHY3D) und die besten Uferpl\xE4tze am See",
      "w.b4": "Amtlich belegte Regeln f\xFCr 36 Seen; alles Ungepr\xFCfte ist klar markiert",
      "w.gps": "Meinen Standort verwenden",
      "w.map": "Auf der Karte oder per Name w\xE4hlen",
      "w.skip": "Mit Beispielplatz weiter (Au, Z\xFCrichsee)",
      "w.noLakeNear": "Kein See in der N\xE4he (600 m). W\xE4hle ein Seeufer auf der Karte.",
      "w.honest": "Der Beissindex ist eine Sch\xE4tzung, keine Garantie. Verbindlich sind immer die aktuellen kantonalen Vorschriften.",
      "d.noteNoLake": "Dieser Punkt liegt an keinem Seeufer: nur die Wetterprognose gilt.",
      "d.noteNoRules": "{lake}: Regeln und Artenliste in der App nicht gepr\xFCft. Der Index beruht auf Wetter und Uferausrichtung; Arten = Annahme Egli/Hecht.",
      "d.noteNoSpecies": "{lake}: Im amtlichen Text gibt es keine artspezifischen Regeln, die Artenliste ist nicht verifiziert. Bewertet wird mit Egli/Hecht als Annahme.",
      "d.noteSpecies": "Artenliste f\xFCr diesen See beruht nicht auf einer Erhebung (Arten aus den kantonalen Regeln).",
      "d.dayOver": "Heute keine erlaubte Zeit mehr",
      "d.dayClosed": "An diesem Tag keine erlaubte Zeit",
      "dayT.window": "Kurzes gutes Fenster",
      "rng.rainMax": "max. {max} mm/h",
      "lr.oldText": "Hinweis: Der neueste gefundene amtliche Text ist {stand} (vor 2024). Es kann eine neuere Fassung geben \u2014 beim Kanton pr\xFCfen.",
      "set.theme": "Farbthema",
      "th.alpine": "Alpen",
      "th.lagoon": "Lagune",
      "th.sunset": "Abendrot",
      "th.glacier": "Gletscher",
      "th.classic": "Klassisch",
      "set.title": "Einstellungen",
      "nav.go": "Route",
      "tr.title": "Luftdruck und Wind \xB7 3 Tage",
      "tr.hint": "F\xFCr Werte auf die Grafik tippen oder dar\xFCberstreichen.",
      "set.lang": "Sprache",
      "rules.protected": "Gesch\xFCtzt",
      "t.length": "L\xE4nge",
      "t.cast": "Wurfgewicht",
      "t.suits": "Geeignet f\xFCr: {list}",
      "t.note": "Das maximale Wurfgewicht nicht \xFCberschreiten; beim Hecht immer ein Stahlvorfach verwenden.",
      "v.title": "Prognosepr\xFCfung (gegen die Messung W\xE4denswil)",
      "v.loading": "Wird geladen\u2026",
      "v.err": "Pr\xFCfdaten nicht verf\xFCgbar: {e}",
      "v.empty": "Noch zu wenige Daten ({s} Prognosen, {o} Messungen). Die Daten werden st\xFCndlich gesammelt.",
      "v.model": "Modell",
      "v.lead": "Vorlauf",
      "v.mae": "Mittl. Fehler",
      "v.bias": "Abweichung",
      "v.dir": "Richtungsfehler",
      "v.note": "Fehler = Prognose \u2212 Messung (km/h). Richtungsfehler kreisf\xF6rmig gerechnet; Stunden unter 3,6 km/h ausgenommen. Die Landstation bildet den Hafen nicht exakt ab.",
      "lead.0": "0\u20136 Std.",
      "lead.1": "6\u201312 Std.",
      "lead.2": "12\u201324 Std.",
      "lead.3": "24\u201348 Std.",
      "lead.4": "48+ Std.",
      "s.title": "Datenquellen",
      "s.labels": "Jeder Wert ist mit seiner Quelle gekennzeichnet: Messung \xB7 Prognose \xB7 Modell \xB7 Berechnet \xB7 Faustregel \xB7 Verlauf \xB7 Keine Daten. Fehlende Daten werden nie erfunden.",
      "s.version": "Version {v} \xB7 Build {d}",
      "moon.0": "Neumond",
      "moon.1": "Zunehmende Sichel",
      "moon.2": "Erstes Viertel",
      "moon.3": "Zunehmender Mond",
      "moon.4": "Vollmond",
      "moon.5": "Abnehmender Mond",
      "moon.6": "Letztes Viertel",
      "moon.7": "Abnehmende Sichel",
      "rod.bigl": "40T-Toray-Karbon \xB7 2000er-Rolle, 6 kg Bremskraft, 5+1 Lager \xB7 8-fach geflochten 0,14 mm",
      "rod.wxm": "30T + 24T Karbon, moderate fast \xB7 10 Seaguide-Ringe \xB7 4000er-Rolle, 9 kg Bremskraft, 5,2:1",
      "rod.biglFor": "Egli-Jig, Dropshot, Carolina, Texas, leichter Zander-Jig",
      "rod.wxmFor": "Schwerer Jig, Zander, Hechtk\xF6der (mit Stahlvorfach)",
      "ta.title": "Zielfisch: {species}",
      "ta.compare": "Auf welchen Fisch heute?",
      "ta.compareNote": "Antippen \u2192 ausf\xFChrliche Analyse f\xFCr diesen Fisch. Die Bewertung ist eine Faustregel.",
      "ta.noWindow": "kein eindeutig gutes Zeitfenster",
      "ta.verdict": "Bewertung",
      "ta.peak": "am besten {time} ({s})",
      "ta.when": "Gute Zeiten",
      "ta.depth": "Tiefe",
      "ta.depthV": "in dieser Jahreszeit tags\xFCber meist {a}\u2013{b} m, in der D\xE4mmerung {c}\u2013{d} m",
      "ta.reachOk": "von hier in Wurfweite ~{d} m erreichbar",
      "ta.reachNo": "von hier in Wurfweite nur ~{d} m \u2014 tieferes Ufer/Steg w\xE4hlen",
      "ta.reachNA": "Tiefe an diesem Punkt nicht vermessen",
      "ta.waterIn": "im bevorzugten Bereich ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "unter dem bevorzugten Bereich ({lo}\u2013{hi} \xB0C) \u2014 langsam f\xFChren",
      "ta.waterWarm": "\xFCber dem bevorzugten Bereich ({lo}\u2013{hi} \xB0C) \u2014 tiefer fischen",
      "ta.legal": "Regel",
      "ta.note": "Tiefen- und Temperaturbereiche sind allgemeine Anglererfahrung (Faustregel), nicht f\xFCr diesen See gemessen.",
      "tech.e-jig": "Jig (Gummifisch)",
      "techS.e-jig": "5\u20137 cm Gummifisch, Jigkopf 5\u201312 g, Haken #2\u20131/0",
      "techR.e-jig": "Absinken lassen, 1\u20132 kurze Spr\xFCnge, wieder zum Grund; die meisten Bisse kommen in der Absinkphase.",
      "techW.e-jig": "Die Ganzjahres-Methode; Steine, Kanten und steile Abbr\xFCche.",
      "tech.e-dropshot": "Dropshot",
      "techS.e-dropshot": "Blei 7\u201314 g unten, Haken #4\u2013#1 20\u201350 cm dar\xFCber, 5\u20138 cm schlanker K\xF6der",
      "techR.e-dropshot": "Blei bleibt am Grund; K\xF6der auf der Stelle zittern lassen, wenige cm ziehen, lange Pausen.",
      "techW.e-dropshot": "Kaltes Wasser und tiefe, ruhige Stellen; eine der besten Methoden f\xFCr Winter-Egli.",
      "tech.e-carolina": "Carolina-Rig",
      "techS.e-carolina": "10\u201320 g Laufblei + Perle + Wirbel, 60\u2013100 cm Fluorocarbon-Vorfach, 5\u20137 cm K\xF6der",
      "techR.e-carolina": "Langsam \xFCber den Grund schleifen, mit Pausen; der K\xF6der schwebt hinter dem Blei.",
      "techW.e-carolina": "Bei Wind und zum Absuchen grosser flacher Fl\xE4chen.",
      "tech.e-texas": "Texas-Rig",
      "techS.e-texas": "7\u201314 g Bullet-Blei, Offset-Haken im K\xF6der versteckt (krautfrei)",
      "techR.e-texas": "Kurze Spr\xFCnge durch Steine und Kraut, \xFCber Hindernisse.",
      "techW.e-texas": "Sommer und Herbst, krautige und steinige Flachzonen.",
      "tech.e-spinner": "Spinner / kleiner Blinker",
      "techS.e-spinner": "Spinner Gr\xF6sse 1\u20133 oder 5\u201312 g Blinker",
      "techR.e-spinner": "Gleichm\xE4ssig einholen, Tempo wechseln; das Blatt muss drehen.",
      "techW.e-spinner": "Aktive Egli in warmem Wasser; flaches Ufer, morgens und abends.",
      "tech.e-crank": "Kleiner Wobbler (Crank)",
      "techS.e-crank": "4\u20137 cm flach oder mitteltief laufender Wobbler",
      "techR.e-crank": "Gleichm\xE4ssig einholen, Steine antippen, kurze Pausen.",
      "techW.e-crank": "Warmes Wasser, Flachzonen und Kanten.",
      "tech.e-pose": "Pose + Wurm",
      "techS.e-pose": "Schlanke Pose (Wurfgewicht 7\u201312 g), Haken #8\u2013#12, Wurm oder Maden knapp \xFCber Grund",
      "techR.e-pose": "K\xF6der ruhig liegen lassen; geht die Pose unter, einige Sekunden warten, dann anschlagen.",
      "techW.e-pose": "Naturk\xF6der; funktioniert auch bei kaltem Wasser und ruhigem Wetter.",
      "tech.z-jig": "Jig (Zander)",
      "techS.z-jig": "10\u201312 cm Gummifisch, Jigkopf 14\u201328 g",
      "techR.z-jig": "Faulenzen mit Grundkontakt: 2 Kurbelumdrehungen, absinken lassen; Bisse kommen in der Absinkphase.",
      "techW.z-jig": "Tiefe Kanten, abends und nachts; beste Zeit im Herbst.",
      "tech.z-dropshot": "Dropshot (Zander)",
      "techS.z-dropshot": "Blei 10\u201320 g, Haken #1\u20132/0, 7\u201310 cm schlanker K\xF6der, Vorfach 30\u201360 cm",
      "techR.z-dropshot": "Sehr langsam auf der Stelle f\xFChren, lange Pausen.",
      "techW.z-dropshot": "Kaltes Wasser, tags\xFCber tief stehende Zander.",
      "tech.z-wobbler": "Schlanker Wobbler (Nacht)",
      "techS.z-wobbler": "9\u201313 cm schlanker, flach laufender Wobbler",
      "techR.z-wobbler": "Sehr langsam und gleichm\xE4ssig am flachen Ufer entlang.",
      "techW.z-wobbler": "Nachts und in der D\xE4mmerung kommt der Zander ins Flache; warme Jahreszeit.",
      "tech.z-deadbait": "Toter K\xF6derfisch (Grund)",
      "techS.z-deadbait": "Toter K\xF6derfisch, Laufblei 15\u201330 g, Fluorocarbon-Vorfach, Haken #1\u20132/0",
      "techR.z-deadbait": "Am Grund liegen lassen, Schnur locker; beim Biss einige Sekunden geben.",
      "techW.z-deadbait": "Abends und nachts, kaltes Wasser; K\xF6derfisch-Regeln je See verschieden.",
      "tech.h-shad": "Grosser Gummifisch (Hecht)",
      "techS.h-shad": "10\u201318 cm Gummifisch, Jigkopf 15\u201330 g, Stahlvorfach",
      "techR.h-shad": "Mit Grundkontakt oder wellenf\xF6rmig im Mittelwasser, mit Pausen.",
      "techW.h-shad": "Herbst und Winter, tiefere Kanten.",
      "tech.h-spinner": "Spinner / Blinker (Hecht)",
      "techS.h-spinner": "Grosser Spinner Gr\xF6sse 4\u20135 oder 15\u201330 g Blinker, Stahlvorfach",
      "techR.h-spinner": "Gleichm\xE4ssig an der Krautkante, ab und zu zupfen.",
      "techW.h-spinner": "Warme Jahreszeit, flaches, krautiges Ufer.",
      "tech.h-jerk": "Jerkbait / Wobbler",
      "techS.h-jerk": "10\u201315 cm Jerkbait oder Wobbler, Stahlvorfach",
      "techR.h-jerk": "Rhythmische Schl\xE4ge und Pausen; die meisten Bisse kommen in der Pause.",
      "techW.h-jerk": "Sp\xE4tfr\xFChling und Herbst, flache Kanten.",
      "tech.h-deadbait": "Toter K\xF6derfisch (Pose)",
      "techS.h-deadbait": "Toter K\xF6derfisch unter der Pose, Stahlvorfach, Drillingssystem",
      "techR.h-deadbait": "An der Krautkante stehen lassen; zieht die Pose ab, kurz warten, dann anschlagen.",
      "techW.h-deadbait": "Kaltes Wasser und Winter; K\xF6derfisch-Regeln je See verschieden.",
      "tk.r.tooShallow": "Nur ~{d} m in Wurfweite: diese Methode braucht mindestens {need} m.",
      "tk.r.deepShallowLure": "~{d} m tief: dieser flache K\xF6der f\xE4ngt nur an der Kante.",
      "tk.r.deepGood": "~{d} m Tiefe in Reichweite: gut f\xFCr eine Grundmethode.",
      "tk.r.coldSlow": "Wasser {t} \xB0C: Fische tr\xE4ge, langsame K\xF6derf\xFChrung im Vorteil.",
      "tk.r.coldFast": "Wasser {t} \xB0C: schnelle K\xF6der sind im kalten Wasser schwach.",
      "tk.r.coolSlow": "Wasser {t} \xB0C: langsame F\xFChrung etwas besser.",
      "tk.r.coolFast": "Wasser {t} \xB0C: f\xFCr schnelle K\xF6der etwas kalt.",
      "tk.r.warmFast": "Wasser {t} \xB0C: Fische aktiv, schnelle K\xF6der funktionieren.",
      "tk.r.warmSlow": "Wasser {t} \xB0C: sehr langsame F\xFChrung im warmen Wasser weniger n\xF6tig.",
      "tk.r.noTemp": "Wassertemperatur unbekannt: Temperatur nicht bewertet.",
      "tk.r.windHard": "Wind {w} km/h: Schnurkontrolle mit dieser Methode schwierig.",
      "tk.r.windGood": "Wind {w} km/h: eine schwere Grundmethode kommt mit Wind gut zurecht.",
      "tk.r.calmFinesse": "Windstill: ideal f\xFCr feine K\xF6derf\xFChrung.",
      "tk.r.nightMethod": "Dunkel: das ist eine Nachtmethode.",
      "tk.r.nightOnly": "Tags\xFCber: diese Methode wirkt im Dunkeln.",
      "tk.r.lightBad": "Bei diesem Licht schwach: Sichtk\xF6der bringen nachts wenig.",
      "tk.r.lowLight": "Wenig Licht: gute Zeit f\xFCr bewegte K\xF6der.",
      "tk.r.season": "In dieser Jahreszeit eine bekannt f\xE4ngige Methode.",
      "tk.r.baitRule": "K\xF6derfisch: lebende K\xF6derfische sind an vielen Seen verboten, auch tote sind geregelt; Seeregeln pr\xFCfen.",
      "tk.alts": "Weitere passende Methoden",
      "bd.all": "Alle {n} Erfolge zeigen",
      "cm.todayOne": "1 Fang heute",
      "cm.foryou": "F\xFCr dich",
      "cm.todayT": "Wo beisst es gerade?",
      "cm.todayN": "{n} F\xE4nge heute",
      "cm.question": "Frage",
      "cm.answer": "Antworten",
      "cm.reply": "Antworten",
      "cm.replyingTo": "Antwort an {name}",
      "cm.kindCatch": "Fang",
      "cm.kindQ": "Frage an alle",
      "cm.qLabel": "Deine Frage",
      "cm.qPh": "z. B. Was l\xE4uft gerade am {lake} auf Egli?",
      "cm.qSend": "Frage stellen",
      "cm.qShort": "Bitte schreib deine Frage etwas genauer (mind. 8 Zeichen).",
      "cm.act.reply": "{name} hat dir geantwortet:",
      "cm.act.mention": "{name} hat dich erw\xE4hnt:",
      "cm.act.post": "{name} hat einen Fang geteilt",
      "n.social": "Community: Petri Heil, Kommentare, Follower (max. 2 pro Tag)",
      "push.s.title": "Bisszyt Community",
      "push.s.likes": "{n}\xD7 Petri Heil f\xFCr deinen Fang",
      "push.s.comments": "{n} neue Kommentare",
      "push.s.follows": "{n} neue Follower",
      "push.s.post1": "{name} hat einen Fang geteilt",
      "push.s.posts": "{n} neue F\xE4nge von Leuten, denen du folgst",
      "bd.title": "Erfolge ({n}/{all})",
      "bd.records": "Deine Rekorde",
      "bd.patterns": "Deine Muster",
      "bd.first": "Erster Fang",
      "bd.first.d": "Petri Heil \u2013 der Anfang!",
      "bd.fish10": "10 Fische",
      "bd.fish10.d": "Zweistellig.",
      "bd.fish50": "50 Fische",
      "bd.fish50.d": "Erfahrener Uferfischer.",
      "bd.species3": "3 Arten",
      "bd.species3.d": "Vielseitig.",
      "bd.species5": "5 Arten",
      "bd.species5.d": "Arten-Sammler.",
      "bd.days10": "10 Fischtage",
      "bd.days10.d": "Dranbleiben zahlt sich aus.",
      "bd.days30": "30 Fischtage",
      "bd.days30.d": "Der See kennt dich.",
      "bd.early": "Fr\xFChaufsteher",
      "bd.early.d": "Fang vor 7 Uhr.",
      "bd.late": "Abendfischer",
      "bd.late.d": "Fang nach 20 Uhr.",
      "bd.bigEgli": "Egli ab 30 cm",
      "bd.bigEgli.d": "Ein Kapitaler!",
      "bd.bigHecht": "Hecht ab 70 cm",
      "bd.bigHecht.d": "Respekt!",
      "bd.bigZander": "Zander ab 60 cm",
      "bd.bigZander.d": "Der Glasaugen-Profi.",
      "bd.honest": "Ehrliches Fangbuch",
      "bd.honest.d": "5 Schneider-Tage eingetragen \u2013 so lernt die App am meisten.",
      "bd.photos": "Fotograf",
      "bd.photos.d": "5 F\xE4nge mit Foto.",
      "bite.more": "Mehr: Warum, Alternativen, Regeln",
      "cm.postGone": "Dieser Beitrag ist nicht mehr da.",
      "cm.blocked": "Blockiert \u2013 du siehst diese Person nicht mehr.",
      "cm.activity": "Aktivit\xE4t",
      "cm.following": "Folge ich",
      "cm.allFish": "Alle Fische",
      "cm.top": "F\xE4nge der Woche",
      "cm.followEmpty": "Noch leer. Tippe auf ein Profil \u2192 \u201EFolgen\u201C, dann siehst du hier dessen F\xE4nge.",
      "cm.rulesT": "Community-Regeln",
      "cm.rule1": "Nur eigene Fotos und echte F\xE4nge.",
      "cm.rule2": "Respekt: keine Beleidigungen, Hetze oder Bel\xE4stigung \u2013 null Toleranz.",
      "cm.rule3": "Schonzeiten, Mindestmasse und Fischereirecht einhalten \u2013 keine Beitr\xE4ge, die Verst\xF6sse zeigen.",
      "cm.rule4": "Keine Werbung, kein Spam, keine privaten Daten anderer (auch keine genauen Hotspots anderer).",
      "cm.rule5": "Melden \xFCber \u201E\xB7\xB7\xB7\u201C: Wir pr\xFCfen Meldungen innert 24 Stunden und entfernen Inhalte und Konten, die gegen die Regeln verstossen. Du kannst jede Person blockieren.",
      "cm.rulesOk": "Einverstanden",
      "cm.water": "Wasser",
      "cm.air": "Luft",
      "cm.wind": "Wind",
      "cm.linkCopied": "Link kopiert",
      "cm.share": "Teilen",
      "cm.block": "Blockieren",
      "cm.unblock": "Blockierung aufheben",
      "cm.blockedInfo": "Du hast diese Person blockiert.",
      "cm.offensive": "Bitte ohne Beleidigungen \u2013 der Text wurde nicht gesendet.",
      "cm.catches": "F\xE4nge",
      "cm.followers": "Follower",
      "cm.followingN": "folgt",
      "cm.follow": "Folgen",
      "cm.unfollow": "Gefolgt \u2713",
      "cm.noActivity": "Noch nichts. Teile einen Fang \u2013 hier siehst du dann Petri Heil, Kommentare und neue Follower.",
      "cm.act.like": "{name} sagt Petri Heil",
      "cm.act.comment": "{name} hat kommentiert:",
      "cm.act.follow": "{name} folgt dir jetzt",
      "cm.method": "Methode",
      "cm.condAdd": "Bedingungen anzeigen",
      "set.support": "Hilfe & Kontakt",
      "set.supportB": "Fragen, Fehler oder ein Problem in der Community? Schreib uns.",
      "sp.Aal": "Aal",
      "sp.Nase": "Nase",
      "sp.Regenbogenforelle": "Regenbogenforelle",
      "am.title": "Mein Fischen",
      "am.intro": "Damit jeder Tipp zu dir passt: mit oder ohne Patent, deine Methoden, deine Fische, deine Ruten.",
      "am.open": "Mein Fischen anpassen (Patent, Methoden, Ruten)",
      "am.permitT": "Patent",
      "am.permitQ": "Am {lake} fische ich:",
      "am.patent": "mit Patent",
      "am.free": "ohne Patent",
      "am.unknown": "weiss nicht",
      "am.withPatent": "mit Patent",
      "am.withoutPatent": "ohne Patent (Freiangel)",
      "am.onlyPatent": "Am {lake} ist Fischen nur mit Patent erlaubt (keine Freiangelei f\xFCr Erwachsene).",
      "am.freeUnclear": "Ob am {lake} ohne Patent gefischt werden darf, regeln die amtlichen Texte nicht klar (nicht verifiziert). Wir rechnen deshalb mit Patent.",
      "am.buy": "Patent f\xFCr {lake} kaufen",
      "am.f.rods": "h\xF6chstens {n} Rute",
      "am.f.barbless": "Einzelhaken ohne Widerhaken",
      "am.f.float": "fester Zapfen (Pose) vorgeschrieben",
      "am.f.noLures": "keine Kunstk\xF6der (kein Gummifisch, Jig, Spinner, Wobbler)",
      "am.f.luresUnverified": "Kunstk\xF6der: im amtlichen Text nicht geregelt (nicht verifiziert) \u2013 ohne Patent empfehlen wir sie nicht",
      "am.f.noBaitfish": "keine K\xF6derfische",
      "am.f.flies": "Fliegen erlaubt",
      "am.f.card": "kostenlose Freiangelkarte n\xF6tig",
      "am.freeRulesHere": "Ohne Patent am {lake}:",
      "am.hidden": "Ausgeblendet: {n}",
      "am.hiddenFree": "Ohne Patent hier nicht erlaubt",
      "am.hiddenUnverified": "Ohne Patent nicht verifiziert",
      "am.noneFree": "Ohne Patent bleibt am {lake} f\xFCr {species} keine Methode, die sicher erlaubt ist.",
      "am.noneMethod": "Mit deinen gew\xE4hlten Methoden gibt es f\xFCr {species} keine passende Montage.",
      "am.tryEgli": "Tipp: Egli mit Naturk\xF6der (Wurm an der Pose) geht ohne Patent \u2013 w\xE4hle oben Egli als Zielfisch.",
      "am.yourRod": "Passt zu deiner Rute: {rod}",
      "am.methodsT": "Womit fischst du?",
      "am.m.natural": "Naturk\xF6der",
      "am.md.natural": "Wurm, Made, Teig \u2013 an der Pose oder auf Grund",
      "am.m.soft": "Gummifisch & Jig",
      "am.md.soft": "Jigkopf mit Gummik\xF6der",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Dropshot, Texas, Carolina",
      "am.m.hard": "Hardbaits",
      "am.md.hard": "Spinner, L\xF6ffel, Wobbler, Jerkbait",
      "am.m.deadbait": "K\xF6derfisch",
      "am.md.deadbait": "toter K\xF6derfisch (wo erlaubt)",
      "am.targetsT": "Deine Fische am {lake}",
      "am.noScore": "F\xFCr diesen Fisch berechnen wir noch keine Bisszeit; die Regeln gelten trotzdem.",
      "am.rodsT": "Meine Ruten",
      "am.rodsB": "Mit Wurfgewicht sagt dir Bisszyt, welche Rute du heute nimmst.",
      "am.from": "von g",
      "am.to": "bis g",
      "am.private": "Alles hier bleibt auf deinem Handy und ist f\xFCr niemanden sichtbar.",
      "tech.e-grund": "Grundmontage + Wurm",
      "techS.e-grund": "Laufblei 10\u201325 g, Vorfach 50\u201380 cm, Einzelhaken #8\u2013#10, Wurm oder Maden auf Grund",
      "techR.e-grund": "Leicht gespannt warten; bei Zupfern kurz Schnur geben, dann anschlagen.",
      "techW.e-grund": "Naturk\xF6der auf Grund; gut bei Wind und tiefem Wasser vor dem Ufer.",
      "gate.tomorrow": "morgen",
      "w.start": "Los geht's",
      "w.step": "Schritt {n} von 3",
      "w.free": "Ohne Konto und ohne Karte \u2013 einfach ausprobieren.",
      "w.invited": "Einladung aktiv (Code {code}): Bei deiner ersten Zahlung bekommst du CHF 5 Guthaben f\xFCr Ausr\xFCstung.",
      "w.spotT": "Wo fischst du?",
      "w.spotB": "Wir suchen das n\xE4chste Seeufer und rechnen sofort mit den Live-Daten von dort.",
      "w.fishT": "Worauf fischst du?",
      "w.fishB": "Wir zeigen dir zuerst Zeiten und Montagen f\xFCr diesen Fisch. \xC4ndern kannst du es jederzeit.",
      "w.fishAll": "Alles, was beisst",
      "w.nameL": "Wie d\xFCrfen wir dich nennen? (optional)",
      "w.namePh": "Vorname",
      "w.go": "Meine Bisszeit zeigen",
      "w.nameWhy": "Nur dein Vorname, damit Bisszyt dich begr\xFCsst. Er bleibt auf deinem Handy.",
      "tour.hi": "Hoi {name}!",
      "tour.1t": "Das ist dein Bisszeit-Score.",
      "tour.1b": "0 bis 100: wie gut es heute an deinem Platz beisst. Wind, Druck, Licht, Wassertemperatur und Schonzeiten sind schon eingerechnet.",
      "tour.2t": "Die besten Stunden",
      "tour.2b": "Gr\xFCn heisst: los. Tippe auf einen Tag oder eine Stunde, um zu sehen, warum.",
      "tour.3t": "Was an die Rute kommt",
      "tour.3b": "Die passende Montage f\xFCr Wassertemperatur, Wind und Fisch \u2013 mit Gewicht, Tiefe und Tempo. Kein R\xE4tselraten mehr am Ufer.",
      "tour.4t": "Wie tief es vor dir ist",
      "tour.4b": "Das Tiefenprofil vom Ufer in den See: Du siehst, wie weit du werfen musst, um die Kante zu erreichen.",
      "tour.5t": "F\xE4nge aus der ganzen Schweiz",
      "tour.5b": "In der Community siehst du, was andere heute gefangen haben \u2013 und zeigst deinen eigenen Fang.",
      "tour.6t": "Nie mehr die beste Zeit verpassen",
      "tour.6b": "Wir melden uns am Abend vor einem guten Tag und warnen dich vor Sturm \u2013 mit deinem Namen, ohne Werbung.",
      "tour.home": "Tipp: Tippe in Safari auf Teilen \u203A \xABZum Home-Bildschirm\xBB. Dann startet Bisszyt wie eine App und kann dich vor der besten Zeit erinnern.",
      "tour.next": "Weiter",
      "tour.skip": "\xDCberspringen",
      "tour.done": "Los geht's",
      "tour.later": "Sp\xE4ter",
      "tour.notif": "Ja, erinnere mich",
      "tour.notifFail": "Mitteilungen konnten nicht eingeschaltet werden. Du findest sie in den Einstellungen.",
      "trial.inviteT": "{name}, teste Bisszyt {n} Tage gratis",
      "trial.inviteT0": "Teste Bisszyt {n} Tage gratis",
      "trial.used": "Du hast Bisszyt an {n} Tagen genutzt.",
      "trial.catches": "Im Fangbuch: {n}.",
      "trial.inviteB": "Heute CHF 0. Danach ab {y} im Monat (Jahresabo). Wir erinnern dich 2 Tage vor Ende; k\xFCndbar mit einem Tipp.",
      "trial.preview": "Noch {n} Tage ist alles offen \u2013 auch ohne Test.",
      "trial.preview1": "Heute ist alles noch ohne Test offen.",
      "trial.inviteBtn": "{n} Tage gratis ansehen",
      "gate.kickerName": "Gr\xFCezi {name}! Heute an deinem Platz:",
      "gate.keep": "Mit dem Gratis-Test geht es nahtlos weiter.",
      "pro.terms": "Der Test dauert {n} Tage; wer vorher k\xFCndigt, zahlt nichts. Das Abo verl\xE4ngert sich automatisch und ist jederzeit k\xFCndbar: in Bisszyt unter Einstellungen \u203A Bisszyt Pro \u203A Abo verwalten (bei Kauf im App Store oder bei Google Play dort).",
      "push.stormTitleS": "{spot}: Sturmwarnung",
      "push.stormN": "{name}, Achtung: {what} um etwa {hour}:00 Uhr.",
      "push.dailyTitleS": "Morgen: {spot}",
      "push.dailyN": "{name}, morgen am besten gegen {hour}:00 Uhr: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, Mitteilungen funktionieren \u2713",
      "mail.subject": "Dein Anmeldelink f\xFCr Bisszyt",
      "mail.body": "Tippe auf den Button, um dich bei Bisszyt anzumelden. Der Link gilt 15 Minuten und nur einmal.",
      "mail.button": "Bei Bisszyt anmelden",
      "mail.ignore": "Du hast das nicht angefordert? Dann ignoriere diese E-Mail einfach.",
      "cm.emailLabel": "E-Mail",
      "cm.emailSend": "Anmeldelink senden",
      "cm.emailSent": "Link gesendet. \xD6ffne die E-Mail auf diesem Ger\xE4t und tippe auf den Button.",
      "cm.emailFail": "Senden hat nicht geklappt. Bitte sp\xE4ter nochmals versuchen.",
      "cm.emailMany": "Zu viele Versuche. Bitte in 15 Minuten nochmals.",
      "cm.or": "oder",
      "cm.loginOk": "Du bist angemeldet.",
      "cm.loginBad": "Dieser Anmeldelink ist abgelaufen oder wurde schon benutzt.",
      "shop.payMixed": "Bezahlen: {w} Guthaben + {c} Karte",
      "adm.st.new": "Neu",
      "adm.st.ordered": "Bestellt",
      "adm.st.shipped": "Versandt",
      "adm.st.cancelled": "Storniert",
      "trial.ends": "Dein Gratis-Test endet am {day}; danach startet das Abo: {price}. Wenn du nicht willst, kannst du heute k\xFCndigen.",
      "pro.tl.day5B": "Wir erinnern dich 2 Tage vor Ende in der App",
      "ch.made": "F\xFCr Schweizer Seen gemacht",
      "cm.allCH": "Ganze Schweiz",
      "cm.emptyFeed": "Noch keine Beitr\xE4ge. Teil du den ersten Fang!",
      "cm.like": "Petri Heil",
      "cm.comments": "Kommentare",
      "cm.showComments": "Kommentare ({n})",
      "cm.loadMore": "Mehr laden",
      "cm.featured": "Vorgestelltes Profil",
      "cm.menu": "Optionen",
      "cm.noComments": "Noch keine Kommentare. Schreib den ersten.",
      "cm.writeComment": "Kommentar schreiben\u2026",
      "cm.send": "Senden",
      "cm.noPosts": "Noch keine Beitr\xE4ge.",
      "cm.caption": "Beschreibung",
      "cm.captionPh": "Wie gefangen? K\xF6der, Zeit, Wetter\u2026",
      "cm.length": "L\xE4nge (cm)",
      "jr.shareCommunity": "In der Community teilen",
      "im.title": "Einladen lohnt sich: Rechnung",
      "im.friends": "Kollegen",
      "im.monthlyPlan": "Monatsabo",
      "im.yearlyPlan": "Jahresabo",
      "im.sets": "Beispiel: 10 Kollegen im Monatsabo bringen pro Jahr {n} Dropshot-Sets \xE0 {set}.",
      "im.note": "Pro Zahlung 15 %: im Monatsabo {m}, im Jahresabo {y}. Nur wenn dein Kollege wirklich bezahlt.",
      "adm.orders": "Bestellungen ({n})",
      "adm.none": "Noch keine Bestellungen.",
      "shop.walletHas": "In deinem Guthaben: {v}",
      "shop.payWallet": "Mit Guthaben bezahlen: {v}",
      "shop.ordered": "Bestellung erhalten. Wir bestellen bei Decathlon und schicken es an deine Adresse.",
      "shop.orderFail": "Bestellung fehlgeschlagen. Adresse pr\xFCfen und nochmals versuchen.",
      "shop.a.name": "Vor- und Nachname",
      "shop.a.street": "Strasse und Nummer",
      "shop.a.zip": "PLZ",
      "shop.a.city": "Ort",
      "qc.petri": "Petri Heil, {name}! Zeig das einem Fischerkollegen.",
      "qc.petri0": "Petri Heil! Zeig das einem Fischerkollegen.",
      "wl.title": "Mein Guthaben",
      "wl.pitch": "Lade Fischerkollegen ein: Bei jeder Zahlung bekommst du 15 % davon gutgeschrieben. Mit dem Guthaben bestellst du Ausr\xFCstung.",
      "wl.yourCode": "Dein Einladungscode",
      "wl.invite": "Kollegen einladen",
      "wl.active": "aktive Kollegen",
      "wl.perMonth": "aktuell pro Monat",
      "wl.pending": "ausstehend",
      "wl.toOrder": "Noch {v} bis zur ersten Bestellung (mindestens CHF 30)",
      "wl.canOrder": "Du kannst mit deinem Guthaben bestellen",
      "wl.codePh": "Einladungscode (falls vorhanden)",
      "wl.redeem": "Einl\xF6sen",
      "wl.claimed": "Code hinzugef\xFCgt, danke!",
      "wl.rules": "Gutschriften entstehen nur an den Tagen, an denen dein Kollege bezahlt, und sind nach 14 Tagen verf\xFCgbar. Bei einer R\xFCckerstattung wird die Gutschrift storniert. Das Guthaben wird nicht ausbezahlt, sondern f\xFCr Ausr\xFCstung verwendet. Du verdienst nur an Personen, die du direkt eingeladen hast.",
      "wl.shareText": "{name} l\xE4dt dich zu Bisszyt ein: die beste Beisszeit nach See, Wind und Wassertemperatur. Mein Code: {code}",
      "wl.st.none": "noch nicht gestartet",
      "wl.st.trial": "im Test",
      "wl.st.active": "aktiv",
      "wl.st.past_due": "Zahlung offen",
      "wl.st.canceled": "beendet",
      "wl.e.code": "Code ung\xFCltig.",
      "wl.e.already": "Du hast bereits einen Einladungscode.",
      "wl.e.too_late": "Ein Code kann nur in den ersten 7 Tagen nach der Anmeldung hinzugef\xFCgt werden.",
      "wl.e.already_paying": "Nach dem Abschluss eines Abos kann kein Code mehr hinzugef\xFCgt werden.",
      "wl.e.unknown": "Diesen Code gibt es nicht.",
      "wl.e.self": "Du kannst deinen eigenen Code nicht verwenden.",
      "pro.tl.today": "Heute",
      "pro.tl.todayB": "Alles offen, CHF 0",
      "pro.tl.day5": "Tag 5",
      "pro.tl.day7": "Tag 7",
      "pro.tl.day7B": "Abo startet: {v}; jederzeit k\xFCndbar",
      "pro.manage": "Abo verwalten",
      "pro.fail": "Etwas ist schiefgelaufen. Bitte nochmals versuchen.",
      "gate.kicker": "Gr\xFCezi! Heute an deinem Platz:",
      "gate.window": "Beste Zeit {w}",
      "gate.noWindow": "Heute kein eindeutig gutes Zeitfenster",
      "gate.score": "Tagesnote {n}/100",
      "shop.title": "Montage-Sets",
      "shop.intro": "Alles, was eine Methode braucht, in einer Liste. Die Produkte werden f\xFCr dich bei Decathlon Schweiz bestellt und an deine Adresse geschickt.",
      "shop.setFor": "Set f\xFCr {tech}",
      "shop.partsOnly": "Nur Zubeh\xF6r",
      "shop.complete": "Mit Rute + Rolle",
      "shop.view": "Bei Decathlon ansehen",
      "shop.add": "In den Warenkorb",
      "shop.added": "Im Warenkorb",
      "shop.cart": "Warenkorb",
      "shop.clear": "Leeren",
      "shop.total": "Total",
      "shop.left": "Noch {v} bis zur Bestellung (mindestens CHF 30)",
      "shop.ready": "Bestellung m\xF6glich",
      "shop.order": "Bestellen",
      "shop.soon": "Bestellung, Guthaben und Bezahlung starten mit dem Launch im App Store / bei Google Play.",
      "shop.note": "Preise von decathlon.ch, Stand {date}, k\xF6nnen sich \xE4ndern; es gilt der Preis bei der Bestellung. Die Bilder sind Zeichnungen des Teiletyps, keine Produktfotos.",
      "shop.patent": "Kunstk\xF6der brauchen an vielen Seen ein Patent; Seeregeln pr\xFCfen.",
      "shop.openSet": "Set f\xFCr diese Methode: {v}",
      "shop.myRods": "Meine Ruten",
      "gk.rod": "Rute: wirft den K\xF6der und \xFCbertr\xE4gt den Biss",
      "gk.reel": "Rolle: h\xE4lt die Schnur und holt den Fisch ein",
      "gk.braid": "Geflochtene Schnur: dehnt sich nicht, Biss kommt direkt an",
      "gk.fluoro": "Fluorocarbon-Vorfach: im Wasser fast unsichtbar",
      "gk.dsweight": "Dropshot-Blei: h\xE4lt die Montage am Grund",
      "gk.hook": "Haken: f\xFCr Dropshot und Wacky",
      "gk.softbait": "Gummik\xF6der: imitiert einen kleinen Fisch",
      "gk.jighead": "Jigkopf: Gewicht und Haken in einem",
      "gk.leader": "Stahlvorfach: Pflicht gegen Hechtz\xE4hne",
      "gk.shadset": "Fertig montierte Gummifische",
      "set.privacy": "Datenschutz",
      "cm.joinHint": "Ein Tipp zum Anmelden, um deinen Fang zu teilen",
      "cm.post": "Fang teilen",
      "cm.latest": "Neueste F\xE4nge der Community",
      "cm.ctaLive": "Teile ein Foto deines Fangs und auf Wunsch den Platz, damit andere Fischer ihn sehen.",
      "cm.delete": "L\xF6schen",
      "cm.report": "Melden",
      "cm.reported": "Gemeldet, danke.",
      "cm.posted": "Geteilt!",
      "cm.signinT": "Anmelden",
      "cm.signinB": "Melde dich an, um deinen Fang zu teilen. Wir speichern nur Name und E-Mail; Nummer und Platz sind freiwillig.",
      "cm.signinFail": "Anmeldung fehlgeschlagen. Bitte nochmals versuchen.",
      "cm.signinPrivacy": "Konto und alle Beitr\xE4ge kannst du jederzeit unter Einstellungen > Profil l\xF6schen.",
      "cm.needPhoto": "Bitte w\xE4hle ein Foto.",
      "cm.postFail": "Teilen fehlgeschlagen. Verbindung pr\xFCfen und nochmals versuchen.",
      "cm.pickPhoto": "Foto w\xE4hlen",
      "cm.species": "Fisch",
      "cm.date": "Datum",
      "cm.place": "Platz",
      "cm.placeNote": "Der genaue Standort wird nicht gespeichert, nur der Platzname, den du eingibst. Standortdaten im Foto werden vor dem Senden entfernt.",
      "cm.sending": "Wird gesendet\u2026",
      "cm.publish": "Teilen",
      "pf.account": "Angemeldet: {email}",
      "pf.signout": "Abmelden",
      "pf.delAccount": "Konto l\xF6schen",
      "pf.delConfirm": "Sicher? Nochmals tippen: Konto und alle Beitr\xE4ge werden gel\xF6scht",
      "pf.syncFail": "Profil konnte nicht im Konto gespeichert werden.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, bei jedem Fischen einen Schritt voraus",
      "pro.sub": "{n} Tage gratis testen, danach j\xE4hrlich oder monatlich weiter.",
      "pro.yearly": "J\xE4hrlich",
      "pro.monthly": "Monatlich",
      "pro.year": "Jahr",
      "pro.month": "Monat",
      "pro.perMonth": "nur {v} pro Monat",
      "pro.vsMonthly": "Mit dem Monatsabo {v} pro Jahr",
      "pro.flex": "Jederzeit monatlich k\xFCndbar",
      "pro.value": "{m} im Monat: weniger als eine Box Gummifische bei Decathlon ({p}). Daf\xFCr ein Jahr lang jeden Tag die richtige Zeit und die richtige Montage.",
      "pro.f.ch": "Ganze Schweiz: amtliche Regeln von 36 Seen, Schonzeiten, Mindestmasse",
      "pro.f.days": "10-Tage-Prognose: Wind, B\xF6en, Regen, Luftdruck Stunde f\xFCr Stunde",
      "pro.f.water": "Wassertemperatur und Tiefenkarte f\xFCr 22 Seen",
      "pro.f.best": "Jeden Tag die besten Beisszeiten und Zielfisch-Analyse",
      "pro.f.tackle": "Montage passend zu den Bedingungen: 15 Methoden, Gewicht, Farbe, F\xFChrung",
      "pro.f.map": "Dein Platz auf der Karte, Uferstellen und Route",
      "pro.f.log": "Fangbuch und eine Prognose, die aus deinen F\xE4ngen lernt",
      "pro.f.community": "Community: F\xE4nge und Pl\xE4tze anderer Fischer",
      "pro.f.noads": "Unbegrenzte Nutzung, keine Werbung",
      "pro.cta": "{n} Tage gratis starten",
      "pro.soon": "Das Abo startet mit dem Launch im App Store und bei Google Play. Bis dahin ist alles gratis offen.",
      "pf.createT": "Profil erstellen",
      "pf.createB": "Dein Name gen\xFCgt: die App spricht dich pers\xF6nlich an. Foto, Nummer und Lieblingsplatz nur wenn du willst.",
      "pf.create": "Erstellen",
      "pf.edit": "Bearbeiten",
      "pf.phonePublic": "f\xFCr andere Fischer sichtbar",
      "pf.phoneHidden": "verborgen",
      "pf.needName": "Bitte gib deinen Namen ein.",
      "pf.badEmail": "Die E-Mail-Adresse scheint ung\xFCltig.",
      "pf.badPhone": "Die Telefonnummer scheint ung\xFCltig.",
      "pf.badPhoto": "Das Foto konnte nicht gelesen werden.",
      "pf.photo": "Foto",
      "pf.photoRemove": "Entfernen",
      "pf.name": "Name",
      "pf.email": "E-Mail",
      "pf.phone": "Telefon",
      "pf.optional": "optional",
      "pf.showPhone": "Meine Nummer f\xFCr andere Fischer sichtbar machen (um zusammen zu fischen)",
      "pf.spot": "Lieblingsplatz",
      "pf.useSpot": "Aktueller Platz",
      "pf.local": "Dein Profil ist vorerst nur auf diesem Ger\xE4t gespeichert. Sobald Konten starten, kannst du es \xFCbernehmen.",
      "pf.save": "Speichern",
      "pf.cancel": "Abbrechen",
      "pf.delete": "Profil l\xF6schen",
      "pf.askT": "D\xFCrfen wir dich kennenlernen?",
      "pf.askB": "Du nutzt Bisszyt seit ein paar Tagen. Mit deinem Namen spricht dich die App pers\xF6nlich an. Dauert 10 Sekunden, alles andere ist freiwillig.",
      "pf.later": "Sp\xE4ter",
      "gr.m": "Guten Morgen, {name}",
      "gr.d": "Guten Tag, {name}",
      "gr.e": "Guten Abend, {name}",
      "gr.n": "Gute Nacht, {name}",
      "share.cta": "An einen Fischerkollegen senden",
      "share.text": "Mit dieser App sehe ich die beste Beisszeit nach See, Wind und Wassertemperatur. Schau mal:",
      "share.textName": "{name} empfiehlt dir Bisszyt: die beste Beisszeit nach See, Wind und Wassertemperatur und die passende Montage.",
      "share.copied": "Link kopiert",
      "cm.tab": "Community",
      "cm.dev": "Entwickler der App",
      "cm.spot": "Lieblingsplatz",
      "cm.posts": "Beitr\xE4ge: {n}",
      "cm.verified": "Verifiziertes Konto",
      "cm.ctaT": "Zeig hier auch deinen Fang",
      "cm.ctaB": "Bald kann jede und jeder ein eigenes Profil er\xF6ffnen: Fang mit Foto teilen, auf Wunsch den Lieblingsplatz zeigen und mit anderen Fischern zusammen angeln. Trag deine F\xE4nge schon jetzt ins Fangbuch ein.",
      "cm.ctaBtn": "Fang eintragen",
      "tk.noneGood": "Zu dieser Stunde und an dieser Stelle passt keine Methode wirklich; unten die am wenigsten schlechte.",
      "tk.weak": "Gerade schwach ({n})",
      "tk.fit": "Passt {n}",
      "tk.freeArtificial": "Ohne Patent (Freiangelei) ist an vielen Seen nur Naturk\xF6der erlaubt (z. B. Bodensee, Walensee, Z\xFCrichsee). Kunstk\xF6der wie Jig, Dropshot oder Spinner brauchen meist ein Patent; Seeregeln pr\xFCfen.",
      "tk.freeNatural": "Naturk\xF6der: die Art, die die Freiangelei ohne Patent an vielen Seen erlaubt (z. B. Bodensee, Walensee, Z\xFCrichsee); Details je See verschieden.",
      "tk.lakeGear": "{lake}: amtliche Ger\xE4teregeln",
      "adv.c.worm": "Frischer Wurm oder Maden",
      "adv.c.deadbait": "Kleine Fische aus demselben See (Regeln pr\xFCfen)",
      "adv.s.still": "Ruhig liegen lassen, ab und zu ganz leicht bewegen"
    };
  }
});

// ../src/i18n/en.ts
var en;
var init_en = __esm({
  "../src/i18n/en.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    en = {
      "app.updated": "Updated {age}",
      "app.loading": "Loading\u2026",
      "app.auto": "auto every 10 min",
      "app.newVersion": "A new version is available.",
      "app.update": "Update",
      "app.refresh": "Refresh",
      "tab.panel": "Overview",
      "tab.forecast": "Forecast",
      "tab.fish": "Fish",
      "tab.map": "Map",
      "tab.more": "Log",
      "spot.select": "Choose spot",
      "spot.fromMap": "Pick on map",
      "spot.main": "Halbinsel Au \xB7 Pier",
      "err.section": "This section could not be loaded",
      "err.retry": "Try again",
      "time.now": "just now",
      "time.min": "{n} min ago",
      "time.hour": "{n} h ago",
      "time.day": "{n} days ago",
      "day.today": "Today",
      "day.tomorrow": "Tomorrow",
      "slot.sabah": "Morning",
      "slot.ogle": "Midday",
      "slot.os": "Afternoon",
      "slot.aksam": "Evening",
      "slot.past": "Past",
      "kind.MEASURED": "Measured",
      "kind.FORECAST": "Forecast",
      "kind.MODELLED": "Modelled",
      "kind.DERIVED": "Calculated",
      "kind.HEURISTIC": "Rule of thumb",
      "kind.HISTORICAL": "History",
      "kind.UNAVAILABLE": "No data",
      "src.live": "up to date",
      "src.cached": "cached",
      "src.error": "error",
      "src.loading": "loading",
      "lvl.iyi": "Good",
      "lvl.orta": "Fair",
      "lvl.kotu": "Poor",
      "lvl.yok": "No data",
      "score.veryGood": "Very good",
      "score.good": "Good",
      "score.ok": "Fair",
      "score.weak": "Weak",
      "score.blocked": "Not suitable",
      "dayT.veryGood": "Very good day",
      "dayT.good": "Good day",
      "dayT.ok": "Fair day",
      "dayT.weak": "Weak day",
      "r.wind.calm": "Calm",
      "r.wind.light": "Light",
      "r.wind.moderate": "Moderate",
      "r.wind.fresh": "Fresh",
      "r.wind.strong": "Very strong",
      "r.gust.ok": "Easy",
      "r.gust.care": "Caution",
      "r.gust.hard": "Strong",
      "r.gust.danger": "Dangerous",
      "r.rain.dry": "Dry",
      "r.rain.light": "Very light",
      "r.rain.rain": "Rainy",
      "r.rain.heavy": "Heavy rain",
      "r.press.falling": "Falling",
      "r.press.steady": "Steady",
      "r.press.rising": "Rising fast",
      "r.side.on": "from the lake onto the shore",
      "r.side.off": "from the land out onto the lake",
      "r.side.cross": "along the shore",
      "r.noData": "No data",
      "dir.variable": "No direction (very weak)",
      "dir.0": "From the north",
      "dir.1": "From the north-northeast",
      "dir.2": "From the northeast",
      "dir.3": "From the east-northeast",
      "dir.4": "From the east",
      "dir.5": "From the east-southeast",
      "dir.6": "From the southeast",
      "dir.7": "From the south-southeast",
      "dir.8": "From the south",
      "dir.9": "From the south-southwest",
      "dir.10": "From the southwest",
      "dir.11": "From the west-southwest",
      "dir.12": "From the west",
      "dir.13": "From the west-northwest",
      "dir.14": "From the northwest",
      "dir.15": "From the north-northwest",
      "face.0": "north",
      "face.1": "north-northeast",
      "face.2": "northeast",
      "face.3": "east-northeast",
      "face.4": "east",
      "face.5": "east-southeast",
      "face.6": "southeast",
      "face.7": "south-southeast",
      "face.8": "south",
      "face.9": "south-southwest",
      "face.10": "southwest",
      "face.11": "west-southwest",
      "face.12": "west",
      "face.13": "west-northwest",
      "face.14": "northwest",
      "face.15": "north-northwest",
      "wx.clear": "Clear",
      "wx.partly": "Partly cloudy",
      "wx.cloud": "Overcast",
      "wx.fog": "Fog",
      "wx.drizzle": "Drizzle",
      "wx.rain": "Rain",
      "wx.snow": "Snow",
      "wx.showers": "Showers",
      "wx.snowShowers": "Snow showers",
      "wx.storm": "Thunderstorm",
      "wx.variable": "Changeable",
      "wx.unknown": "Unknown",
      "q.wind": "Wind",
      "q.gust": "Gusts",
      "q.rain": "Rain",
      "q.pressure": "Pressure",
      "q.air": "Air",
      "q.water": "Water",
      "q.waterModel": "Water (model)",
      "q.feels": "feels like {v}\xB0",
      "q.cloud": "cloud {v}%",
      "q.time": "Time",
      "u.kmh": "km/h",
      "d.bestHour": "Best time {time} \xB7 {species}",
      "d.legend.good": "Good",
      "d.legend.ok": "Fair",
      "d.legend.weak": "Weak",
      "d.legend.none": "Not suitable / night",
      "d.wxStrip": "Weather by time",
      "d.week": "10 days",
      "d.farNote": "Distant day: ECMWF model only, may change as the date gets closer. Data refreshes every 10 minutes.",
      "d.farTag": "1 model",
      "d.hourly": "Times of day",
      "d.bestTag": "Best day",
      "d.statWind": "Wind, km/h",
      "d.statGust": "Gusts, km/h",
      "d.bySpecies": "By species",
      "d.nowMeasured": "Measured {time} ({age}) \xB7 {station} station, {km} km",
      "d.depth": "Depth from the pier into the lake",
      "d.sources": "Data sources and freshness",
      "d.danger": "{what} expected around {time}.",
      "d.dangerStorm": "Thunderstorm",
      "d.dangerGust": "Dangerous gusts ({v} km/h)",
      "d.best.great": "Best {ranges}",
      "d.best.good": "Good: {ranges}",
      "d.best.none": "No clear good window",
      "d.flag.storm": "thunderstorm risk",
      "d.flag.gusty": "strong gusts",
      "d.flag.rainy": "rainy",
      "d.and": " and ",
      "slot.bestAt": "Best: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Pier",
      "p.lake": "lake",
      "p.light": "Light rod (~30 m cast): bottom about {d} m",
      "p.heavy": "Heavy jig (~50 m cast): bottom about {d} m",
      "p.shallow": "The first {m} m of shallow water are not surveyed (less than 5 m deep).",
      "p.loading": "Loading depth data\u2026",
      "p.none": "No depth profile for this spot.",
      "h.close": "Close",
      "h.why": "{label} \u2014 why?",
      "h.model": "Model: {m} \xB7 The score is a rule of thumb, not a catch guarantee.",
      "h.windIs": "The wind blows {side}.",
      "h.lastModel": "(last model value)",
      "f.numbers": "Hourly values",
      "f.hideNumbers": "Hide values",
      "f.colorNote": "Colour: green good, yellow fair, red poor. Wind and gusts in km/h, rain in mm/h. Tap a row \u2192 details for that hour.",
      "f.models": "Which model is used?",
      "f.hideModels": "Hide model info",
      "f.hours": "{n} hours",
      "f.noData": "no data",
      "f.modelsNote": "For each hour the most precise available model is used: {list}.",
      "fi.goodHours": "Good times: {ranges}",
      "fi.noGood": "No clearly good times for this species.",
      "fi.peak": "peak {time}",
      "fi.note": "Tap a coloured bar \u2192 explanation for that hour. The score is a rule of thumb. You have {n} entries.",
      "fi.learnOn": "The score now also takes your own catches into account.",
      "fi.learnOff": "After 20 entries the score starts learning from your catches.",
      "fi.mine": "From your log",
      "fi.insight": "{species}: most of your catches in {wind} km/h wind and in the {slot} ({n} entries).",
      "fi.techniques": "Techniques for {species}",
      "hb.early": "early morning",
      "hb.morning": "morning",
      "hb.noon": "middle of the day",
      "hb.afternoon": "afternoon",
      "hb.evening": "evening",
      "fx.safety": "Safety",
      "fx.gust": "Gusts",
      "fx.hours": "Legal hours",
      "fx.season": "Season",
      "fx.wind": "Wind",
      "fx.onshore": "Onshore wind",
      "fx.offshore": "Offshore wind",
      "fx.cross": "Crosswind",
      "fx.side": "Shore direction",
      "fx.waves": "Waves",
      "fx.light": "Light",
      "fx.pressure": "Pressure",
      "fx.water": "Water temperature",
      "fx.wtrend": "Water trend",
      "fx.cloud": "Cloud",
      "fx.rain": "Rain",
      "fx.depth": "Depth",
      "fx.personal": "Your entries",
      "fx.closed": "Closed season",
      "fd.closed": "This species is in its closed season on this lake \u2014 release any catch immediately.",
      "fd.protected": "This species is protected all year on this lake.",
      "fd.storm": "Thunderstorm expected \u2014 a carbon rod attracts lightning, leave the shore.",
      "fd.gustDanger": "Gusts {v} km/h \u2014 dangerous.",
      "fd.gustCare": "Gusts {v} km/h \u2014 casting and control are difficult.",
      "fd.hours": "Outside the legal fishing hours for this lake.",
      "fd.spawn": "Possible spawning period \u2014 handle fish gently, consider releasing.",
      "fd.season.top": "Very good season (autumn feeding).",
      "fd.season.good": "Good season.",
      "fd.season.weak": "Weak season \u2014 fish are deep and sluggish.",
      "fd.season.mid": "Average season.",
      "fd.wind.none": "No wind data.",
      "fd.wind.calm": "Calm ({v} km/h) \u2014 easy casting, clear bottom contact.",
      "fd.wind.light": "Light wind ({v} km/h) \u2014 good.",
      "fd.wind.fresh": "Fresh wind ({v} km/h) \u2014 bottom contact with light lures gets harder.",
      "fd.wind.strong": "Very strong wind ({v} km/h) \u2014 hard to control.",
      "fd.onshore": "The wind blows from the lake onto the shore: baitfish are pushed towards the bank.",
      "fd.onshoreStrong": "Strong onshore wind: waves and spray, take care.",
      "fd.offshore": "The wind blows from the land onto the lake: the water at the shore stays calm.",
      "fd.cross": "Crosswind: slight drift, easy to control.",
      "fd.side.unknown": "Shore direction unknown or wind very weak.",
      "fd.waves": "Estimated waves ~{cm} cm ({km} km of open water upwind) \u2014 light lures are hard to control.",
      "fd.light.twilight": "Dawn or dusk \u2014 the most active time.",
      "fd.light.nightZander": "Darkness \u2014 zander hunt now.",
      "fd.light.night": "Darkness \u2014 this species hunts by sight, low activity.",
      "fd.light.bright": "Bright midday sun \u2014 zander retreat to deep water.",
      "fd.light.soft": "Overcast daytime \u2014 soft light.",
      "fd.press.falling": "Pressure falling ({v} hPa / 3 h) \u2014 feeding before the front.",
      "fd.press.rising": "Pressure rising fast (+{v} hPa / 3 h) \u2014 quiet after the front.",
      "fd.press.post": "+{v} hPa in 24 h \u2014 after a front.",
      "fd.press.steady": "Steady pressure.",
      "fd.water.ok": "{v} \xB0C (model) \u2014 suitable.",
      "fd.water.out": "{v} \xB0C (model) \u2014 outside the preferred range of {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "No water temperature available.",
      "fd.wtrend.cool": "The water is cooling ({v} \xB0C/day).",
      "fd.wtrend.warm": "The water is warming (+{v} \xB0C/day).",
      "fd.cloud": "Overcast sky ({v}%).",
      "fd.rain.mod": "Steady rain {v} mm/h \u2014 harder lure control and time on the bank.",
      "fd.rain.shower": "Showers: unstable air, sudden gusts possible.",
      "fd.rain.risk": "Chance of rain {v}\xA0%.",
      "fd.rain.heavy": "Heavy rain {v} mm/h \u2014 poor for shore fishing.",
      "fd.rain.light": "Light rain {v} mm/h \u2014 hardly affects the bite.",
      "fd.depth.none": "No surveyed water deeper than 5 m within casting range.",
      "fd.depth.pike": "~{v} m within casting range \u2014 pike also use the edge.",
      "fd.depth.drop": "~{v} m within casting range \u2014 drop-off advantage.",
      "fd.personal.pos": "You have often caught fish in similar conditions.",
      "fd.personal.neg": "You have few entries in these conditions.",
      "m.layerMap": "Map",
      "m.layerAir": "Aerial",
      "m.layerDepth": "Depth (colour + 10 m contours)",
      "m.layerHill": "Lake bed relief",
      "m.picked": "Selected point",
      "m.checking": "checking canton\u2026",
      "m.namePh": "Spot name (e.g. end of pier)",
      "m.save": "Save as spot",
      "m.added": "Saved and selected.",
      "m.spotN": "Spot {n}",
      "m.saved": "Saved spots",
      "m.delete": "Delete",
      "m.about": "About the depth data",
      "m.locating": "Getting location\u2026",
      "m.noGeo": "Location is not supported.",
      "m.geoAcc": "\xB1{m} m accuracy (location stays on the device).",
      "m.geoErr": "Location unavailable: {e}",
      "m.main": "Au pier",
      "qc.button": "Catch",
      "qc.saved": "{species} saved \u2014 add a photo and length later under Log \u203A History.",
      "qc.failed": "Could not save: {e}",
      "sp.Egli": "Perch",
      "sp.Zander": "Zander",
      "sp.Hecht": "Pike",
      "sp.Forelle": "Trout",
      "sp.Felchen": "Whitefish",
      "sp.Seesaibling": "Arctic char",
      "sp.\xC4sche": "Grayling",
      "sp.Di\u011Fer": "Other",
      "mo.journal": "Catches",
      "mo.notify": "Notifications",
      "mo.guide": "Values",
      "mo.rules": "Rules",
      "mo.tackle": "Tackle",
      "mo.reliability": "Reliability",
      "mo.sources": "Sources",
      "j.new": "New",
      "j.history": "History",
      "j.stats": "Statistics",
      "j.count": "Count",
      "j.length": "Length (cm)",
      "j.weight": "Weight (g)",
      "j.technique": "Technique (drop shot, jig\u2026)",
      "j.bait": "Lure / colour / weight",
      "j.note": "Note",
      "j.when": "Time (empty = now)",
      "j.photo": "Add photo",
      "j.save": "Save",
      "j.autoNote": "Weather, wind, pressure and water temperature are added automatically from that hour. Everything stays on this device only.",
      "j.all": "All",
      "j.total": "fish in total",
      "j.days": "days",
      "j.bySpecies": "By species",
      "j.byMonth": "By month",
      "j.biggest": "Biggest fish",
      "j.biggestLen": "biggest {cm} cm",
      "j.export": "Export (JSON)",
      "j.fish": "{n} fish",
      "j.delete": "Delete",
      "j.confirm": "Yes, delete",
      "j.cancel": "Cancel",
      "j.saveFail": "Could not save: {e}",
      "n.title": "Notifications",
      "n.homescreen": "For notifications on iPhone: Safari \u2192 Share \u2192 Add to Home Screen, then open the app from the Home Screen.",
      "n.unsupported": "This device does not support Web Push (iOS 16.4 or later required).",
      "n.storm": "Thunderstorm and dangerous gust warning (12 hours ahead)",
      "n.daily": "Every evening at 19:00 \u2014 tomorrow\u2019s best time",
      "n.enable": "Turn on notifications",
      "n.test": "Send test",
      "n.disable": "Turn off",
      "n.on": "Turned on \u2713",
      "n.off": "Turned off.",
      "n.testOk": "Test notification sent \u2713",
      "n.testFail": "Test failed.",
      "n.note": "Warnings are calculated for the main spot Au. The storm warning is an app rule, not an official warning.",
      "n.denied": "Notification permission not granted (iPhone Settings \u2192 Notifications \u2192 Bisszyt).",
      "n.noDevice": "This device or browser does not support notifications.",
      "n.server": "Server registration failed (HTTP {s}).",
      "g.title": "What do the values mean?",
      "g.wind": "Wind 0\u201315 km/h is good (calm included): easy casting, clear bottom contact. 15\u201322 fair, above 22 poor.",
      "g.gust": "Gusts under 30 easy, 30\u201340 caution, above 40 poor, above 55 dangerous.",
      "g.dir": "Direction = where the wind comes from; the arrow shows where it blows to. Onshore wind pushes baitfish towards the pier.",
      "g.rain": "Rain: under 0.5 mm per hour counts as dry, above 2 mm is heavy.",
      "g.press": "Pressure: steady or slowly falling is good; rising faster than 2 hPa in 3 hours (after a front) is poor.",
      "g.ownRules": "These limits are the app\u2019s own rules of thumb, not official values.",
      "g.water": "Water temperature (preferred by species)",
      "g.colors": "Score colours",
      "g.colorsText": "70 and above good (80+ very good) \xB7 55\u201369 fair \xB7 below 55 weak \xB7 grey: night, outside legal hours or thunderstorm",
      "g.pressRow": "steady / falling",
      "g.pressBad": "rising fast",
      "push.stormTitle": "Au: storm warning",
      "push.storm": "{what}, around {hour}:00.",
      "push.thunder": "Thunderstorm",
      "push.gust": "Dangerous gusts {v} km/h",
      "push.dailyTitle": "Tomorrow at Au",
      "push.daily": "Best tomorrow: around {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Notifications are working \u2713",
      "bite.tackleFor": "Tackle: {species}",
      "bite.title": "What\u2019s biting here?",
      "bite.at": "for {time}",
      "bite.rodYours": "Your rod: {rod}",
      "bite.rodGeneric": "Suggested rod: {range} g casting weight",
      "bite.why": "Why this rig?",
      "bite.others": "Other species",
      "leg.open": "Open",
      "leg.closed": "Closed season ({from}\u2013{to})",
      "leg.protected": "Protected all year",
      "leg.min": "min. {cm} cm",
      "leg.limit": "{n} per day",
      "leg.noLimit": "no daily limit",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Natural colours (green, brown, silver)",
      "adv.c.bright": "Bright colours (chartreuse, orange, white)",
      "adv.c.dark": "Dark or UV colours (black, purple, UV)",
      "adv.s.slow": "Very slow retrieve, long pauses",
      "adv.s.normal": "Normal pace, short pauses",
      "adv.s.fast": "Faster, livelier retrieve",
      "adv.l.steel": "Steel or titanium leader (at least 7 kg) is a must",
      "adv.l.fluoroZ": "Fluorocarbon leader 0.28\u20130.30 mm",
      "adv.l.fluoroE": "Fluorocarbon leader 0.20\u20130.25 mm",
      "adv.r.deep": "~{d} m deep within casting range: heavier to reach the bottom.",
      "adv.r.wind": "Wind {w} km/h: heavier against line drift.",
      "adv.r.calm": "Calm: lighter, more natural presentation.",
      "adv.r.dark": "Darkness: a dark silhouette shows up better.",
      "adv.r.lowlight": "Low light or murky water: bright colours stand out.",
      "adv.r.clear": "Bright and clear: natural colours spook fish less.",
      "q.leader": "Leader",
      "q.colour": "Colour",
      "q.speed": "Retrieve",
      "q.weight": "Weight",
      "sg.title": "Fish in the lake",
      "sg.lake": "Lake",
      "sg.where": "Where?",
      "sg.how": "How to catch",
      "sg.bait": "Lures and rig",
      "sg.best": "Best time",
      "sg.rules": "Lake Zurich rule",
      "sg.catch": "Angler catch 2024: Lake Zurich {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Source: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, annual report 2024.",
      "sg.general": "The tips are based on general angling experience (rules of thumb), with no guarantee.",
      "sg.photo": "Photo: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Details",
      "sg.egli.where": "Rocky shorelines, pier posts and weed edges near the shore; deeper in winter (10\u201330 m).",
      "sg.egli.how": "Small jig, drop shot or small spoon close to the bottom with short hops.",
      "sg.egli.bait": "5\u20137 cm shad or worm; 5\u201314 g; fluorocarbon leader 0.20\u20130.25 mm.",
      "sg.egli.best": "Autumn (September\u2013November), dawn and dusk.",
      "sg.zander.where": "Deep drop-offs and bottom structure, 10\u201325 m by day; shallower at dusk and at night.",
      "sg.zander.how": "Heavy jig, step-by-step retrieve along the bottom; bites usually come on the drop.",
      "sg.zander.bait": "10\u201312 cm shad, 14\u201328 g jig head; fluorocarbon leader 0.28\u20130.30 mm.",
      "sg.zander.best": "Autumn; dawn, dusk and cloudy, windy days.",
      "sg.hecht.where": "Weed and reed edges, piers, transitions from shallow to deep water.",
      "sg.hecht.how": "Spinners, spoons, jerkbaits or large shads with varied speed.",
      "sg.hecht.bait": "Lures 10\u201320 cm, 15\u201340 g; a steel or titanium leader is a must.",
      "sg.hecht.best": "Autumn and early winter; all day, especially when overcast.",
      "sg.forelle.where": "Open water near baitfish shoals, in cool deep layers; close to the surface in spring.",
      "sg.forelle.how": "Long casts from shore with spoons or wobblers; mostly caught trolling from a boat.",
      "sg.forelle.bait": "Spoons 10\u201325 g, slim wobblers; fluorocarbon leader 0.25\u20130.30 mm.",
      "sg.forelle.best": "Spring (outside the closed season); cool, cloudy days.",
      "sg.felchen.where": "Open water, 5\u201340 m deep depending on the season; sometimes at the surface feeding on insects.",
      "sg.felchen.how": "Mostly vertical fishing from a boat with a \u201CHegene\u201D nymph rig; difficult from shore.",
      "sg.felchen.bait": "Small nymphs, fine line 0.12\u20130.16 mm, sensitive tip.",
      "sg.felchen.best": "Spring and summer; calm days without wind.",
      "sg.seesaibling.where": "Cold, deep water, usually below 20 m.",
      "sg.seesaibling.how": "Deep vertical fishing or trolling; rarely caught from shore.",
      "sg.seesaibling.bait": "Small spoon, pilk or nymph; fine tackle.",
      "sg.seesaibling.best": "Late winter and spring (outside the closed season).",
      "sg.aesche.where": "Flowing, clean and cold waters; rare in the lake.",
      "sg.aesche.how": "Protected all year in Lake Zurich \u2014 release immediately and gently.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Add to favourites",
      "fav.remove": "Remove from favourites",
      "fav.title": "Favourites",
      "fav.here": "You are here",
      "m.nearYou": "Nearest saved spot: {name} ({d} m)",
      "m.follow": "Follow my location",
      "tab.guide": "Fish guide",
      "fi.tabHours": "Day by day",
      "leg.unknown": "No rule given for this lake",
      "leg.lakeNone": "This spot is not on a supported lake (Lake Zurich, Obersee, Lake Zug).",
      "leg.noteLake": "{lake} rules ({stand}). Other lakes have different rules.",
      "leg.limitNA": "daily limit not stated in the document",
      "sp.Tr\xFCsche": "Burbot",
      "sp.Rotauge": "Roach",
      "sp.Rotfeder": "Rudd",
      "sp.Brachsmen": "Bream",
      "sp.Schleie": "Tench",
      "sp.Karpfen": "Carp",
      "sp.Alet": "Chub",
      "sp.Hasel": "Dace",
      "sp.Laube": "Bleak",
      "sp.Kaulbarsch": "Ruffe",
      "sp.Wels": "Wels catfish",
      "sp.Barbe": "Barbel",
      "sp.Sonnenbarsch": "Pumpkinseed",
      "sg.truesche.where": "Deep, cold bottom; closer to the shore in winter.",
      "sg.truesche.how": "Ledger rig at night with worm or fish strip.",
      "sg.truesche.best": "Winter (December\u2013February), at night.",
      "sg.rotauge.where": "Shoals close to the shore, along weed edges and piers.",
      "sg.rotauge.how": "Float rig with a small hook, maggot, bread or corn.",
      "sg.rotauge.best": "Spring and autumn, all day.",
      "sg.rotfeder.where": "Shallow, weedy and sunny shore areas, near the surface.",
      "sg.rotfeder.how": "Light float, bread or maggot at the surface.",
      "sg.rotfeder.best": "Summer, warm calm days.",
      "sg.brachsmen.where": "Deeper flats with a soft bottom.",
      "sg.brachsmen.how": "Feeder or ledger rig with groundbait; worm, maggot, corn.",
      "sg.brachsmen.best": "Late summer and autumn, evening and night.",
      "sg.schleie.where": "Reeds and weed, shallow muddy areas.",
      "sg.schleie.how": "Float set just above the bottom; worm or corn.",
      "sg.schleie.best": "Early summer, very early in the morning.",
      "sg.karpfen.where": "Shallow bays that warm up, and weed edges.",
      "sg.karpfen.how": "Ledger rig (hair rig), corn or boilie; patience.",
      "sg.karpfen.best": "May\u2013September, warm nights.",
      "sg.alet.where": "Shore structures, piers and stream mouths.",
      "sg.alet.how": "Float with bread or a small spinner.",
      "sg.alet.best": "Spring to autumn.",
      "sg.hasel.where": "Close to the shore in flowing or choppy water.",
      "sg.hasel.how": "Fine float rig, maggot.",
      "sg.hasel.best": "Spring and autumn.",
      "sg.laube.where": "Large shoals at the surface, around piers.",
      "sg.laube.how": "Very light float, tiny hook, maggot; also caught as baitfish.",
      "sg.laube.best": "Summer, all day.",
      "sg.kaulbarsch.where": "Bottom, stones and pier posts; together with perch.",
      "sg.kaulbarsch.how": "Small drop shot or worm under a float.",
      "sg.kaulbarsch.best": "All year, especially in autumn.",
      "sg.wels.where": "Deep holes, harbours and around structures.",
      "sg.wels.how": "Heavy tackle; dead baitfish or a large bottom bait; strong line.",
      "sg.wels.best": "Summer nights.",
      "sg.barbe.where": "Current over gravel; mostly stream mouths (Obersee).",
      "sg.barbe.how": "Ledger rig; worm or cheese.",
      "sg.barbe.best": "Summer, evenings.",
      "sg.sonnenbarsch.where": "Shallow, warm, weedy shore.",
      "sg.sonnenbarsch.how": "Small float and worm.",
      "sg.sonnenbarsch.best": "Summer.",
      "sg.present": "Species recorded in this lake",
      "sg.minor": "Other recorded species of little interest to anglers: {list}",
      "sg.noRule": "No separate rule for this species in this source",
      "sg.rigs": "Suitable rigs",
      "sg.fish": "Fish",
      "sg.tackle": "Rigs",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Soft plastic shad on a lead-head hook, hopped along the bottom.",
      "rig.jig.use": "5\u201328 g; small shad for perch, large for zander/pike.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Weight at the very end, hook 20\u201360 cm above; the lure shakes just above the bottom.",
      "rig.dropshot.use": "7\u201320 g weight, 5\u201310 cm soft bait.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Sliding weight, bead and swivel; a long leader lets the lure move freely.",
      "rig.carolina.use": "10\u201325 g, leader 60\u2013100 cm; good in a fresh wind.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Bullet weight right in front of the lure, hook point hidden in the bait; weedless.",
      "rig.texas.use": "7\u201314 g; between stones and weed.",
      "rig.spinner.name": "Spinner / spoon",
      "rig.spinner.what": "Spinning or wobbling metal lure; attracts with vibration and flash.",
      "rig.spinner.use": "5\u201330 g; steady retrieve or with pauses.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Hard floating or sinking fish imitation; the lip sets the running depth.",
      "rig.wobbler.use": "7\u201315 cm; steel leader for pike.",
      "rig.pose.name": "Float rig",
      "rig.pose.what": "The float holds the bait at the chosen depth and shows the bite.",
      "rig.pose.use": "Fine line, small hook; maggot, worm, bread, corn.",
      "rig.grund.name": "Ledger / feeder",
      "rig.grund.what": "A weight or feeder rests on the bottom and the bait waits there.",
      "rig.grund.use": "Bream, carp, burbot, barbel; with groundbait.",
      "rig.hegene.name": "Hegene",
      "rig.hegene.what": "Several small nymphs on one line, worked slowly in a vertical motion.",
      "rig.hegene.use": "Whitefish and char; mostly from a boat.",
      "rig.koederfisch.name": "Deadbait",
      "rig.koederfisch.what": "Dead baitfish on a float or ledger rig; for predators.",
      "rig.koederfisch.use": "Pike, zander, wels catfish; steel leader (pike).",
      "tg.label": "Target fish",
      "tg.all": "All",
      "why.title": "Why?",
      "why.best": "Best time for {species} at {time}: ",
      "why.minus": "Against: ",
      "pot.go": "Go to this spot",
      "pot.calc": "Calculating\u2026",
      "rng.wind": "good 0\u201315",
      "rng.gust": "good < 30",
      "rng.rain": "good < 0.5 mm/h",
      "rng.water": "good {lo}\u2013{hi} \xB0C",
      "jr.quick": "Quick log",
      "jr.quickHint": "Tap a species \u2014 time, place and weather are saved automatically.",
      "jr.edit": "Edit",
      "jr.save": "Save changes",
      "jr.added": "{species} saved.",
      "jr.details": "Add details",
      "jr.rod": "Rod",
      "jr.rodNone": "Not selected",
      "jr.myRods": "My tackle",
      "jr.rodAdd": "Add tackle",
      "jr.rodName": "Name (e.g. Spin 2.40 m 10\u201330 g)",
      "jr.rodHint": "Optional: add your tackle to see which rod caught what.",
      "jr.photoRemove": "Remove photo",
      "jr.empty": "No entries yet. Tap a species above to log your first fish.",
      "jr.byRod": "By rod",
      "hl.ok": "Data check: all {n} checks passed",
      "hl.warn": "Data check: {n} warning(s) \u2014 use affected values with care",
      "hl.what": "Every time data arrives, values are checked for plausible ranges, freshness and forecast\u2013measurement agreement; invalid values are dropped. The server runs the same check hourly.",
      "hl.device": "Checks on this device",
      "hl.server": "Server check",
      "hl.serverNA": "No server check available yet.",
      "hl.title": "Data check",
      "fd.gustFeel": "Gusts {v} km/h \u2014 line bows, bites are hard to feel.",
      "fd.waves.high": "Estimated waves ~{cm} cm ({km} km of open water) \u2014 hard from shore with light tackle.",
      "fd.onshoreNeutral": "Onshore wind; the advantage fades as waves build.",
      "jr.blank": "No fish today",
      "jr.blankHours": "How many hours?",
      "jr.blankSaved": "Blank session saved ({h} h).",
      "jr.blankWhy": "Log blank days too: the app learns which conditions did not work.",
      "jr.official": "This log stays on this device and does not replace the canton's official catch statistics. If the canton requires a catch report, file it separately through the official channel.",
      "jr.officialApp": "Canton's official app",
      "jr.noFish": "No fish",
      "jr.hours": "{h} h",
      "m.layerOsm": "Piers & fishing spots (OSM)",
      "m.osmFishing": "Fishing spot (OSM)",
      "m.osmPier": "Pier (OSM)",
      "m.outsideCH": "This point seems to be outside Switzerland.",
      "m.autoName": "{lake} shore",
      "m.geoDenied": 'Location access denied. iPhone: Settings \u203A Privacy \u203A Location Services \u203A Safari \u203A "While Using the App".',
      "m.searchPh": "Search a place or lake (e.g. Spiez, Thunersee)",
      "m.noResult": "No results.",
      "m.canton": "Canton {c}",
      "m.depthHere": "depth (swissBATHY3D)",
      "m.noDepthHere": "no sounding here (land or under 5 m)",
      "m.onWater": "This point is on the lake, {m} m from the shore. Saving moves it to the nearest bank.",
      "m.addedSnapped": "Added and selected. Point moved to the nearest bank ({m} m).",
      "m.noDepthShort": "no depth map",
      "m.resolving": "Checking data sources for this point\u2026",
      "m.notLake": "This point is not within 600 m of a lake. The weather forecast works; water, depth and rules are not available here (rivers not supported yet).",
      "m.hintCH": "Tap the map, search a place or use your location. You can save spots anywhere in Switzerland; each spot shows which data is available.",
      "m.aboutCH": "Lake outlines: BAFU/swisstopo VECTOR25. Depth: swisstopo swissBATHY3D (22 surveyed lakes, only below ~5 m). Water temperature: Eawag Alplakes (3D or 1D model). Level: BAFU. Measured wind: nearest MeteoSwiss station.",
      "m.osmNote": "Orange dots are OpenStreetMap community data (piers, fishing spots). Access and fishing permission are not verified \u2014 check on site.",
      "rg.lake": "Lake",
      "rg.max": "max {m} m deep",
      "rg.noLake": "No lake nearby",
      "rg.forecast": "Weather forecast",
      "rg.forecastV": "MeteoSwiss ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Measured wind",
      "rg.windV": "{name} station \xB7 {km} km",
      "rg.windNone": "No station within 30 km \u2014 forecast only",
      "rg.water": "Water temperature",
      "rg.water3d": "Eawag 3D model (point-specific)",
      "rg.water1d": "Eawag 1D model (lake average)",
      "rg.waterNone": "No model for this lake",
      "rg.level": "Water level",
      "rg.levelV": "BAFU measurement \xB7 {name}",
      "rg.levelNominal": "Not measured \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Depth map",
      "rg.depthYes": "swissBATHY3D available",
      "rg.depthNo": "No surveyed depth for this point",
      "rg.shore": "Shore orientation",
      "rg.shoreV": "faces the lake at {deg}\xB0 (from outline)",
      "rg.rules": "Fishing rules",
      "rg.rulesYes": "Checked against source ({stand})",
      "rg.rulesNo": "Not verified in the app yet \u2014 follow cantonal rules",
      "bs.title": "Best shore spots on this lake",
      "bs.pier": "Pier",
      "bs.shore": "{lake} shore",
      "bs.shoreShort": "Shore",
      "bs.depth": "{d} m within cast",
      "bs.faces": "faces {dir}",
      "bs.none": "No suitable shore spot could be computed for this hour.",
      "bs.note": "Computed for the selected hour: shore orientation and wind run over the lake (waves) from the lake outline, swissBATHY3D depth where available, weather forecast. Piers come from OpenStreetMap. Access, private land, protected areas and permission to fish from piers are not verified \u2014 check on site.",
      "cp.0": "north",
      "cp.1": "northeast",
      "cp.2": "east",
      "cp.3": "southeast",
      "cp.4": "south",
      "cp.5": "southwest",
      "cp.6": "west",
      "cp.7": "northwest",
      "lr.conflict": "Sources conflict",
      "lr.closedNow": "Closed season now",
      "lr.noMin": "no minimum size",
      "lr.noClosed": "no closed season",
      "lr.perDay": "{n} per day",
      "lr.noLimit": "no daily limit",
      "lr.source": "Official source",
      "lr.notes": "Source notes (original text)",
      "lr.notesHint": "Quotes from the official text and research notes; partly German, not translated.",
      "lr.hAny": "No time limit in the source",
      "lr.hWindow": "Allowed {s1}\u2013{s2} in summer time \xB7 {w1}\u2013{w2} in winter time",
      "lr.hSun": "From {b} min before sunrise to {a} min after sunset",
      "lr.hSun0": "From sunrise to sunset",
      "lr.hBan": "{f}\u2013{to}: banned {a}\u2013{b}",
      "lr.hBanAll": "All year: banned {a}\u2013{b}",
      "lr.hours": "Hours",
      "lr.hoursNA": "No hours rule for this lake found in the source.",
      "lr.hoursApp": 'the app marks these hours as "not allowed"',
      "lr.free": "Shore without permit",
      "lr.freeYes": "Free (with conditions)",
      "lr.freeNo": "Permit required",
      "lr.freeNA": "Not verified",
      "lr.patent": "Permit",
      "lr.buy": "Official sales page",
      "lr.sanaYes": "Required",
      "lr.sanaNo": "Not required",
      "lr.sanaNA": "Depends on permit / not verified",
      "lr.gear": "Gear rules",
      "lr.open": "Open points ({n})",
      "lr.sources": "Sources ({n})",
      "lr.disclaimer": "Values taken from official texts and shown with their source (research 04.11.2026). The canton\u2019s current text is always binding; protected and closed zones (maps) are not included here.",
      "lr.notInApp": "Rules for {lake} are not verified in the app yet. Read the canton\u2019s fishing page before fishing.",
      "lr.noLakeHere": "The selected spot is not on a lake.",
      "lr.federal": "Federal baseline (all of Switzerland)",
      "lr.federalText": "VBGF: eel (Aal) and Nase may not be caught. SaNa (proof of competence) required for annual permits. Live bait fish only where the canton allows it; barbed hooks only for SaNa holders and only where the canton allows it. Minimum sizes: trout 35 cm (larger lakes below 800 m, elsewhere 22), Arctic char 22, whitefish 25, grayling 28 cm \u2014 cantons may be stricter.",
      "leg.lakeNoneCH": "No verified rules in the app for this spot \u2014 follow the cantonal rules.",
      "sg.presentSrc": "Species documented in this lake ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Species list for this lake not verified. Shown are species named in the cantonal rules \u2014 that does not mean they occur in the lake.",
      "sg.notCaught": "not caught in the survey",
      "sg.rulesFrom": "Rules: {lake} ({stand}). Details and sources: {path}.",
      "w.title": "Know when they bite.",
      "w.lead": "Hour-by-hour assessment for your lake shore in Switzerland \u2014 official data, with sources.",
      "w.b1": "Time blocks: wind, gusts, waves, rain, light and pressure assessed together",
      "w.b2": "Measurements: nearest MeteoSwiss station, BAFU lake level, Eawag water temperature",
      "w.b3": "Depth map (swissBATHY3D) and the best shore spots on the lake",
      "w.b4": "Officially sourced rules for 36 lakes; anything unverified is clearly marked",
      "w.gps": "Use my location",
      "w.map": "Choose on the map or by name",
      "w.skip": "Continue with the sample spot (Au, Z\xFCrichsee)",
      "w.noLakeNear": "No lake within 600 m. Pick a lake shore on the map.",
      "w.honest": "The bite score is an estimate, not a guarantee. The canton\u2019s current rules are always binding.",
      "d.noteNoLake": "This point is not on a lake shore: only the weather forecast applies.",
      "d.noteNoRules": "{lake}: rules and species list not verified in the app. The score uses weather and shore orientation; species assumed perch/pike.",
      "d.noteNoSpecies": "{lake}: the official text has no species-specific rules and the species list is not verified. Scored assuming perch/pike.",
      "d.noteSpecies": "Species list for this lake is not survey-based (species from the cantonal rules).",
      "d.dayOver": "No allowed hours left today",
      "d.dayClosed": "No allowed hours on this day",
      "dayT.window": "A short good window",
      "rng.rainMax": "max {max} mm/h",
      "lr.oldText": "Note: the newest official text found is {stand} (before 2024). A newer version may exist \u2014 check with the canton.",
      "set.theme": "Colour theme",
      "th.alpine": "Alpine Morning",
      "th.lagoon": "Lagoon",
      "th.sunset": "Sunset",
      "th.glacier": "Glacier",
      "th.classic": "Classic",
      "set.title": "Settings",
      "nav.go": "Directions",
      "tr.title": "Pressure and wind \xB7 3 days",
      "tr.hint": "Tap or drag across the chart to read values.",
      "set.lang": "Language",
      "rules.protected": "Protected",
      "t.length": "Length",
      "t.cast": "Casting weight",
      "t.suits": "Suited for: {list}",
      "t.note": "Do not exceed the maximum casting weight; always use a steel leader for pike.",
      "v.title": "Forecast check (against the W\xE4denswil measurement)",
      "v.loading": "Loading\u2026",
      "v.err": "Verification data unavailable: {e}",
      "v.empty": "Not enough data yet ({s} forecasts, {o} measurements). Data is collected every hour.",
      "v.model": "Model",
      "v.lead": "Lead time",
      "v.mae": "Mean error",
      "v.bias": "Bias",
      "v.dir": "Direction error",
      "v.note": "Error = forecast \u2212 measurement (km/h). Direction error is circular; hours below 3.6 km/h excluded. The land station does not exactly represent the harbour.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Data sources",
      "s.labels": "Every value is labelled with its source: Measured \xB7 Forecast \xB7 Modelled \xB7 Calculated \xB7 Rule of thumb \xB7 History \xB7 No data. Missing data is never made up.",
      "s.version": "Version {v} \xB7 build {d}",
      "moon.0": "New moon",
      "moon.1": "Waxing crescent",
      "moon.2": "First quarter",
      "moon.3": "Waxing gibbous",
      "moon.4": "Full moon",
      "moon.5": "Waning gibbous",
      "moon.6": "Last quarter",
      "moon.7": "Waning crescent",
      "rod.bigl": "40T Toray carbon \xB7 2000 reel, 6 kg drag, 5+1 bearings \xB7 8-strand braid 0.14 mm",
      "rod.wxm": "30T + 24T carbon, moderate fast \xB7 10 Seaguide guides \xB7 4000 reel, 9 kg drag, 5.2:1",
      "rod.biglFor": "Perch jigging, drop shot, Carolina, Texas, light zander jigging",
      "rod.wxmFor": "Heavy jigs, zander, pike lures (with steel leader)",
      "ta.title": "Target: {species}",
      "ta.compare": "Which fish to target today?",
      "ta.compareNote": "Tap \u2192 detailed analysis for that fish. The score is a rule of thumb.",
      "ta.noWindow": "no clearly good window",
      "ta.verdict": "Assessment",
      "ta.peak": "best {time} ({s})",
      "ta.when": "Good times",
      "ta.depth": "Depth",
      "ta.depthV": "this season usually {a}\u2013{b} m by day, {c}\u2013{d} m at dawn/dusk",
      "ta.reachOk": "~{d} m reachable within casting range here",
      "ta.reachNo": "only ~{d} m within casting range here \u2014 pick a deeper shore/pier",
      "ta.reachNA": "depth at this point not surveyed",
      "ta.waterIn": "in the preferred range ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "below the preferred range ({lo}\u2013{hi} \xB0C) \u2014 fish slowly",
      "ta.waterWarm": "above the preferred range ({lo}\u2013{hi} \xB0C) \u2014 go deeper",
      "ta.legal": "Rule",
      "ta.note": "Depth and temperature bands are general angling experience (rule of thumb), not measured for this lake.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "5\u20137 cm shad, jig head 5\u201312 g, hook #2\u20131/0",
      "techR.e-jig": "Let it hit bottom, 1\u20132 short hops, back to bottom; most bites come on the drop.",
      "techW.e-jig": "The all-season method; stones, ledges and steep edges.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Weight 7\u201314 g at the end, hook #4\u2013#1 20\u201350 cm above it, 5\u20138 cm slim bait",
      "techR.e-dropshot": "Keep the weight on the bottom; shake the bait in place, drag a few cm, pause long.",
      "techW.e-dropshot": "Cold water and deep, calm spots; one of the best for winter perch.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "10\u201320 g sliding weight + bead + swivel, 60\u2013100 cm fluorocarbon leader, 5\u20137 cm bait",
      "techR.e-carolina": "Drag slowly along the bottom with pauses; the bait drifts behind the weight.",
      "techW.e-carolina": "In wind and for searching wide flat bottoms.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "7\u201314 g bullet weight, offset hook buried in the bait (weedless)",
      "techR.e-texas": "Short hops through stones and weed, over the snags.",
      "techW.e-texas": "Summer and autumn, weedy and rocky shallows.",
      "tech.e-spinner": "Spinner / small spoon",
      "techS.e-spinner": "Spinner size 1\u20133 or 5\u201312 g spoon",
      "techR.e-spinner": "Steady retrieve with speed changes; the blade must spin.",
      "techW.e-spinner": "Active perch in warm water; shallow shore, morning and evening.",
      "tech.e-crank": "Small crankbait",
      "techS.e-crank": "4\u20137 cm shallow or mid-diving crankbait",
      "techR.e-crank": "Steady retrieve, tick the stones, short pauses.",
      "techW.e-crank": "Warm water, shallows and edges.",
      "tech.e-pose": "Float + worm",
      "techS.e-pose": "Slim float (casting weight 7\u201312 g), hook #8\u2013#12, worm or maggots just above bottom",
      "techR.e-pose": "Let the bait sit; when the float goes under, wait a few seconds, then strike.",
      "techW.e-pose": "Natural bait; works in cold water and calm weather too.",
      "tech.z-jig": "Jig (zander)",
      "techS.z-jig": "10\u201312 cm shad, jig head 14\u201328 g",
      "techR.z-jig": "Bottom-contact steps: 2 turns of the reel, let it fall; bites come on the drop.",
      "techW.z-jig": "Deep edges, evening and night; best in autumn.",
      "tech.z-dropshot": "Drop shot (zander)",
      "techS.z-dropshot": "Weight 10\u201320 g, hook #1\u20132/0, 7\u201310 cm slim bait, leader 30\u201360 cm",
      "techR.z-dropshot": "Work it very slowly in place with long pauses.",
      "techW.z-dropshot": "Cold water, zander holding deep in daytime.",
      "tech.z-wobbler": "Slim wobbler (night)",
      "techS.z-wobbler": "9\u201313 cm slim shallow-running wobbler",
      "techR.z-wobbler": "Very slow, steady retrieve along the shallow shore.",
      "techW.z-wobbler": "At night and dusk zander move shallow; warm season.",
      "tech.z-deadbait": "Dead bait (bottom)",
      "techS.z-deadbait": "Dead bait fish, sliding weight 15\u201330 g, fluorocarbon leader, hook #1\u20132/0",
      "techR.z-deadbait": "Leave it on the bottom with a slack line; give a few seconds on the bite.",
      "techW.z-deadbait": "Evening and night, cold water; bait-fish rules differ by lake.",
      "tech.h-shad": "Big shad (pike)",
      "techS.h-shad": "10\u201318 cm shad, jig head 15\u201330 g, steel leader",
      "techR.h-shad": "Bottom contact or wavy mid-water retrieve with pauses.",
      "techW.h-shad": "Autumn and winter, deeper edges.",
      "tech.h-spinner": "Spinner / spoon (pike)",
      "techS.h-spinner": "Big spinner size 4\u20135 or 15\u201330 g spoon, steel leader",
      "techR.h-spinner": "Steady along the weed edge with occasional twitches.",
      "techW.h-spinner": "Warm season, shallow weedy shore.",
      "tech.h-jerk": "Jerkbait / wobbler",
      "techS.h-jerk": "10\u201315 cm jerkbait or wobbler, steel leader",
      "techR.h-jerk": "Rhythmic jerks and pauses; most bites come on the pause.",
      "techW.h-jerk": "Late spring and autumn, shallow edges.",
      "tech.h-deadbait": "Dead bait (float)",
      "techS.h-deadbait": "Dead bait fish under a float, steel leader, treble-hook rig",
      "techR.h-deadbait": "Let it sit at the weed edge; when the float runs, wait briefly, then strike.",
      "techW.h-deadbait": "Cold water and winter; bait-fish rules differ by lake.",
      "tk.r.tooShallow": "Only ~{d} m within casting reach: this method needs at least {need} m.",
      "tk.r.deepShallowLure": "~{d} m deep: this shallow lure only works along the edge.",
      "tk.r.deepGood": "~{d} m depth within reach: good for a bottom method.",
      "tk.r.coldSlow": "Water {t} \xB0C: fish are slow, a slow presentation has the edge.",
      "tk.r.coldFast": "Water {t} \xB0C: fast lures are weak in cold water.",
      "tk.r.coolSlow": "Water {t} \xB0C: a slow presentation is a little better.",
      "tk.r.coolFast": "Water {t} \xB0C: a bit cold for fast lures.",
      "tk.r.warmFast": "Water {t} \xB0C: fish are active, fast lures work.",
      "tk.r.warmSlow": "Water {t} \xB0C: very slow presentation is less needed in warm water.",
      "tk.r.noTemp": "Water temperature unknown: temperature not rated.",
      "tk.r.windHard": "Wind {w} km/h: line control is hard with this method.",
      "tk.r.windGood": "Wind {w} km/h: a heavy bottom method copes well with wind.",
      "tk.r.calmFinesse": "Calm: ideal for a finesse presentation.",
      "tk.r.nightMethod": "Dark: this is a night method.",
      "tk.r.nightOnly": "Daytime: this method works in the dark.",
      "tk.r.lightBad": "Weak in this light: visual lures do little at night.",
      "tk.r.lowLight": "Low light: a good time for moving lures.",
      "tk.r.season": "A known effective method in this season.",
      "tk.r.baitRule": "Bait fish: live bait fish are banned on many lakes and dead bait fish are regulated too; check the lake rules.",
      "tk.alts": "Other suitable methods",
      "bd.all": "Show all {n} achievements",
      "cm.todayOne": "1 catch today",
      "cm.foryou": "For you",
      "cm.todayT": "Where are they biting?",
      "cm.todayN": "{n} catches today",
      "cm.question": "Question",
      "cm.answer": "Answer",
      "cm.reply": "Reply",
      "cm.replyingTo": "Replying to {name}",
      "cm.kindCatch": "Catch",
      "cm.kindQ": "Ask everyone",
      "cm.qLabel": "Your question",
      "cm.qPh": "e.g. What works for perch at {lake} right now?",
      "cm.qSend": "Ask",
      "cm.qShort": "Please write your question in a bit more detail (8+ characters).",
      "cm.act.reply": "{name} replied to you:",
      "cm.act.mention": "{name} mentioned you:",
      "cm.act.post": "{name} shared a catch",
      "n.social": "Community: Petri Heil, comments, followers (max. 2 a day)",
      "push.s.title": "Bisszyt community",
      "push.s.likes": "{n}\xD7 Petri Heil for your catch",
      "push.s.comments": "{n} new comments",
      "push.s.follows": "{n} new followers",
      "push.s.post1": "{name} shared a catch",
      "push.s.posts": "{n} new catches from people you follow",
      "bd.title": "Achievements ({n}/{all})",
      "bd.records": "Your records",
      "bd.patterns": "Your patterns",
      "bd.first": "First catch",
      "bd.first.d": "Petri Heil \u2013 the start!",
      "bd.fish10": "10 fish",
      "bd.fish10.d": "Double digits.",
      "bd.fish50": "50 fish",
      "bd.fish50.d": "Seasoned shore angler.",
      "bd.species3": "3 species",
      "bd.species3.d": "Versatile.",
      "bd.species5": "5 species",
      "bd.species5.d": "Species collector.",
      "bd.days10": "10 fishing days",
      "bd.days10.d": "Persistence pays.",
      "bd.days30": "30 fishing days",
      "bd.days30.d": "The lake knows you.",
      "bd.early": "Early bird",
      "bd.early.d": "Catch before 7 am.",
      "bd.late": "Evening angler",
      "bd.late.d": "Catch after 8 pm.",
      "bd.bigEgli": "Perch 30 cm+",
      "bd.bigEgli.d": "A real specimen!",
      "bd.bigHecht": "Pike 70 cm+",
      "bd.bigHecht.d": "Respect!",
      "bd.bigZander": "Zander 60 cm+",
      "bd.bigZander.d": "Master of the glass eye.",
      "bd.honest": "Honest logbook",
      "bd.honest.d": "5 blank days logged \u2013 that teaches the app the most.",
      "bd.photos": "Photographer",
      "bd.photos.d": "5 catches with a photo.",
      "bite.more": "More: why, alternatives, rules",
      "cm.postGone": "This post is no longer available.",
      "cm.blocked": "Blocked \u2013 you will no longer see this person.",
      "cm.activity": "Activity",
      "cm.following": "Following",
      "cm.allFish": "All fish",
      "cm.top": "Catches of the week",
      "cm.followEmpty": "Nothing yet. Tap a profile \u2192 \u201CFollow\u201D to see their catches here.",
      "cm.rulesT": "Community rules",
      "cm.rule1": "Only your own photos and real catches.",
      "cm.rule2": "Respect: no insults, hate or harassment \u2013 zero tolerance.",
      "cm.rule3": "Respect closed seasons, minimum sizes and fishing law \u2013 no posts showing violations.",
      "cm.rule4": "No ads, no spam, no private data of others.",
      "cm.rule5": "Report via \u201C\xB7\xB7\xB7\u201D: we review reports within 24 hours and remove content and accounts that break the rules. You can block anyone.",
      "cm.rulesOk": "I agree",
      "cm.water": "Water",
      "cm.air": "Air",
      "cm.wind": "Wind",
      "cm.linkCopied": "Link copied",
      "cm.share": "Share",
      "cm.block": "Block",
      "cm.unblock": "Unblock",
      "cm.blockedInfo": "You blocked this person.",
      "cm.offensive": "Please no insults \u2013 the text was not sent.",
      "cm.catches": "catches",
      "cm.followers": "followers",
      "cm.followingN": "following",
      "cm.follow": "Follow",
      "cm.unfollow": "Following \u2713",
      "cm.noActivity": "Nothing yet. Share a catch \u2013 Petri Heil, comments and new followers show up here.",
      "cm.act.like": "{name} says Petri Heil",
      "cm.act.comment": "{name} commented:",
      "cm.act.follow": "{name} started following you",
      "cm.method": "Method",
      "cm.condAdd": "Show conditions",
      "set.support": "Help & contact",
      "set.supportB": "Questions, bugs or a problem in the community? Write to us.",
      "sp.Aal": "Eel",
      "sp.Nase": "Common nase",
      "sp.Regenbogenforelle": "Rainbow trout",
      "am.title": "My fishing",
      "am.intro": "So every tip fits you: with or without a patent, your methods, your fish, your rods.",
      "am.open": "Adjust my fishing (patent, methods, rods)",
      "am.permitT": "Patent",
      "am.permitQ": "At {lake} I fish:",
      "am.patent": "with patent",
      "am.free": "without patent",
      "am.unknown": "not sure",
      "am.withPatent": "with patent",
      "am.withoutPatent": "without patent (free angling)",
      "am.onlyPatent": "At {lake} fishing is only allowed with a patent (no free angling for adults).",
      "am.freeUnclear": "Whether you may fish without a patent at {lake} is not clearly settled in the official texts (not verified). So we assume a patent.",
      "am.buy": "Buy a patent for {lake}",
      "am.f.rods": "at most {n} rod",
      "am.f.barbless": "single hook without barb",
      "am.f.float": "fixed float required",
      "am.f.noLures": "no artificial lures (no soft bait, jig, spinner, crankbait)",
      "am.f.luresUnverified": "artificial lures: not covered by the official text (not verified) \u2013 we do not recommend them without a patent",
      "am.f.noBaitfish": "no bait fish",
      "am.f.flies": "flies allowed",
      "am.f.card": "free angling card required",
      "am.freeRulesHere": "Without a patent at {lake}:",
      "am.hidden": "Hidden: {n}",
      "am.hiddenFree": "not allowed here without a patent",
      "am.hiddenUnverified": "not verified without a patent",
      "am.noneFree": "Without a patent, no method that is surely allowed is left at {lake} for {species}.",
      "am.noneMethod": "With the methods you chose there is no suitable rig for {species}.",
      "am.tryEgli": "Tip: perch with natural bait (worm under a float) works without a patent \u2013 pick perch as target fish above.",
      "am.yourRod": "Fits your rod: {rod}",
      "am.methodsT": "What do you fish with?",
      "am.m.natural": "Natural bait",
      "am.md.natural": "Worm, maggot, dough \u2013 under a float or on the bottom",
      "am.m.soft": "Soft bait & jig",
      "am.md.soft": "Jig head with soft bait",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Hard baits",
      "am.md.hard": "Spinner, spoon, crankbait, jerkbait",
      "am.m.deadbait": "Bait fish",
      "am.md.deadbait": "dead bait fish (where allowed)",
      "am.targetsT": "Your fish at {lake}",
      "am.noScore": "We do not calculate a bite time for this fish yet; the rules still apply.",
      "am.rodsT": "My rods",
      "am.rodsB": "With casting weight, Bisszyt tells you which rod to take today.",
      "am.from": "from g",
      "am.to": "to g",
      "am.private": "Everything here stays on your phone and is visible to nobody.",
      "tech.e-grund": "Ledger rig + worm",
      "techS.e-grund": "Running sinker 10\u201325 g, leader 50\u201380 cm, single hook #8\u2013#10, worm or maggots on the bottom",
      "techR.e-grund": "Wait with a slightly tight line; on small taps give line briefly, then strike.",
      "techW.e-grund": "Natural bait on the bottom; good in wind and with deep water off the bank.",
      "gate.tomorrow": "tomorrow",
      "w.start": "Let's go",
      "w.step": "Step {n} of 3",
      "w.free": "No account, no card \u2013 just try it.",
      "w.invited": "Invitation active (code {code}): with your first payment you get CHF 5 credit for tackle.",
      "w.spotT": "Where do you fish?",
      "w.spotB": "We find the nearest lake shore and calculate straight away with the live data from there.",
      "w.fishT": "What do you fish for?",
      "w.fishB": "We show you times and rigs for this fish first. You can change it any time.",
      "w.fishAll": "Anything that bites",
      "w.nameL": "What should we call you? (optional)",
      "w.namePh": "First name",
      "w.go": "Show my bite time",
      "w.nameWhy": "Only your first name, so Bisszyt can greet you. It stays on your phone.",
      "tour.hi": "Hi {name}!",
      "tour.1t": "This is your bite-time score.",
      "tour.1b": "0 to 100: how well they bite at your spot today. Wind, pressure, light, water temperature and closed seasons are already included.",
      "tour.2t": "The best hours",
      "tour.2b": "Green means: go. Tap a day or an hour to see why.",
      "tour.3t": "What goes on the rod",
      "tour.3b": "The right rig for water temperature, wind and fish \u2013 with weight, depth and pace. No more guessing on the bank.",
      "tour.4t": "How deep it is in front of you",
      "tour.4b": "The depth profile from the shore into the lake: you see how far you need to cast to reach the drop-off.",
      "tour.5t": "Catches from all of Switzerland",
      "tour.5b": "In the community you see what others caught today \u2013 and show your own catch.",
      "tour.6t": "Never miss the best time again",
      "tour.6b": "We get in touch the evening before a good day and warn you about storms \u2013 with your name, no ads.",
      "tour.home": "Tip: in Safari tap Share \u203A \u201CAdd to Home Screen\u201D. Then Bisszyt starts like an app and can remind you before the best time.",
      "tour.next": "Next",
      "tour.skip": "Skip",
      "tour.done": "Let's go",
      "tour.later": "Later",
      "tour.notif": "Yes, remind me",
      "tour.notifFail": "Notifications could not be switched on. You will find them in Settings.",
      "trial.inviteT": "{name}, try Bisszyt free for {n} days",
      "trial.inviteT0": "Try Bisszyt free for {n} days",
      "trial.used": "You have used Bisszyt on {n} days.",
      "trial.catches": "In your logbook: {n}.",
      "trial.inviteB": "Today CHF 0. Then from {y} a month (yearly plan). We remind you 2 days before it ends; cancel with one tap.",
      "trial.preview": "Everything stays open for {n} more days \u2013 even without the trial.",
      "trial.preview1": "Today everything is still open without the trial.",
      "trial.inviteBtn": "See the {n}-day free trial",
      "gate.kickerName": "Gr\xFCezi {name}! Today at your spot:",
      "gate.keep": "With the free trial everything simply carries on.",
      "pro.terms": "The trial lasts {n} days; cancel before and you pay nothing. The subscription renews automatically and can be cancelled any time: in Bisszyt under Settings \u203A Bisszyt Pro \u203A Manage subscription (if bought in the App Store or on Google Play, there).",
      "push.stormTitleS": "{spot}: storm warning",
      "push.stormN": "{name}, heads up: {what} around {hour}:00.",
      "push.dailyTitleS": "Tomorrow: {spot}",
      "push.dailyN": "{name}, best tomorrow around {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, notifications are working \u2713",
      "mail.subject": "Your Bisszyt sign-in link",
      "mail.body": "Tap the button to sign in to Bisszyt. The link works once and for 15 minutes.",
      "mail.button": "Sign in to Bisszyt",
      "mail.ignore": "Didn't ask for this? Just ignore this email.",
      "cm.emailLabel": "Email",
      "cm.emailSend": "Send sign-in link",
      "cm.emailSent": "Link sent. Open the email on this device and tap the button.",
      "cm.emailFail": "Sending failed. Please try again later.",
      "cm.emailMany": "Too many attempts. Please try again in 15 minutes.",
      "cm.or": "or",
      "cm.loginOk": "You are signed in.",
      "cm.loginBad": "This sign-in link has expired or was already used.",
      "shop.payMixed": "Pay: {w} wallet + {c} card",
      "adm.st.new": "New",
      "adm.st.ordered": "Ordered",
      "adm.st.shipped": "Shipped",
      "adm.st.cancelled": "Cancelled",
      "trial.ends": "Your free trial ends on {day}; then the subscription starts: {price}. If you do not want it, you can cancel today.",
      "pro.tl.day5B": "We remind you in the app 2 days before it ends",
      "ch.made": "Made for Swiss lakes",
      "cm.allCH": "All of Switzerland",
      "cm.emptyFeed": "No posts yet. Share the first catch!",
      "cm.like": "Petri Heil",
      "cm.comments": "Comments",
      "cm.showComments": "Comments ({n})",
      "cm.loadMore": "Load more",
      "cm.featured": "Featured profile",
      "cm.menu": "Options",
      "cm.noComments": "No comments yet. Write the first one.",
      "cm.writeComment": "Write a comment\u2026",
      "cm.send": "Send",
      "cm.noPosts": "No posts yet.",
      "cm.caption": "Caption",
      "cm.captionPh": "How did you catch it? Bait, time, weather\u2026",
      "cm.length": "Length (cm)",
      "jr.shareCommunity": "Share in the community",
      "im.title": "Invite and earn: the maths",
      "im.friends": "Friends",
      "im.monthlyPlan": "Monthly plan",
      "im.yearlyPlan": "Yearly plan",
      "im.sets": "Example: 10 friends on the monthly plan earn {n} drop-shot sets at {set} per year.",
      "im.note": "15 % per payment: {m} on the monthly plan, {y} on the yearly plan. Only when your friend really pays.",
      "adm.orders": "Orders ({n})",
      "adm.none": "No orders yet.",
      "shop.walletHas": "In your wallet: {v}",
      "shop.payWallet": "Pay with wallet: {v}",
      "shop.ordered": "Order received. We order it at Decathlon and send it to your address.",
      "shop.orderFail": "Order failed. Check the address and try again.",
      "shop.a.name": "Full name",
      "shop.a.street": "Street and number",
      "shop.a.zip": "Postcode",
      "shop.a.city": "Town",
      "qc.petri": "Petri Heil, {name}! Show this to a fishing friend.",
      "qc.petri0": "Petri Heil! Show this to a fishing friend.",
      "wl.title": "My wallet",
      "wl.pitch": "Invite fishing friends: every time they pay, 15 % of the payment goes to your wallet. Use it to order gear.",
      "wl.yourCode": "Your invite code",
      "wl.invite": "Invite a friend",
      "wl.active": "active friends",
      "wl.perMonth": "per month right now",
      "wl.pending": "pending",
      "wl.toOrder": "{v} more to your first order (minimum CHF 30)",
      "wl.canOrder": "You can order with your wallet",
      "wl.codePh": "Invite code (if you have one)",
      "wl.redeem": "Redeem",
      "wl.claimed": "Code added, thanks!",
      "wl.rules": "Credit is added only on the days your friend pays and can be used after 14 days. Refunded payments reverse the credit. The balance is not paid out in cash; it is spent on gear. You earn only from people you invited directly.",
      "wl.shareText": "{name} invites you to Bisszyt: the best bite time from lake, wind and water temperature. My code: {code}",
      "wl.st.none": "not started",
      "wl.st.trial": "in trial",
      "wl.st.active": "active",
      "wl.st.past_due": "payment due",
      "wl.st.canceled": "stopped",
      "wl.e.code": "Invalid code.",
      "wl.e.already": "You already have an invite code.",
      "wl.e.too_late": "A code can only be added within 7 days of signing up.",
      "wl.e.already_paying": "A code cannot be added after subscribing.",
      "wl.e.unknown": "We could not find this code.",
      "wl.e.self": "You cannot use your own code.",
      "pro.tl.today": "Today",
      "pro.tl.todayB": "Everything open, CHF 0",
      "pro.tl.day5": "Day 5",
      "pro.tl.day7": "Day 7",
      "pro.tl.day7B": "Subscription starts: {v}; cancel any time",
      "pro.manage": "Manage subscription",
      "pro.fail": "Something went wrong. Please try again.",
      "gate.kicker": "Gr\xFCezi! Today at your spot:",
      "gate.window": "Best time {w}",
      "gate.noWindow": "No clearly good window today",
      "gate.score": "Day score {n}/100",
      "shop.title": "Tackle sets",
      "shop.intro": "Everything a method needs in one list. Products are ordered for you from Decathlon Switzerland and sent to your address.",
      "shop.setFor": "Set for {tech}",
      "shop.partsOnly": "Accessories only",
      "shop.complete": "With rod + reel",
      "shop.view": "View at Decathlon",
      "shop.add": "Add to cart",
      "shop.added": "Added to cart",
      "shop.cart": "Cart",
      "shop.clear": "Empty",
      "shop.total": "Total",
      "shop.left": "{v} more to order (minimum CHF 30)",
      "shop.ready": "Ready to order",
      "shop.order": "Order",
      "shop.soon": "Ordering, wallet and payment open with the App Store / Google Play launch.",
      "shop.note": "Prices from decathlon.ch as of {date} and may change; the price at ordering applies. Pictures are drawings of the item type, not product photos.",
      "shop.patent": "Artificial lures need a permit on many lakes; check the lake rules.",
      "shop.openSet": "Set for this method: {v}",
      "shop.myRods": "My rods",
      "gk.rod": "Rod: casts the bait and lets you feel the bite",
      "gk.reel": "Reel: holds the line and brings the fish in",
      "gk.braid": "Braided line: no stretch, the bite comes straight through",
      "gk.fluoro": "Fluorocarbon leader: almost invisible in water",
      "gk.dsweight": "Drop-shot weight: keeps the rig on the bottom",
      "gk.hook": "Hooks: for drop shot and wacky",
      "gk.softbait": "Soft bait: imitates a small fish",
      "gk.jighead": "Jig head: weight and hook in one",
      "gk.leader": "Steel leader: a must against pike teeth",
      "gk.shadset": "Pre-rigged soft baits",
      "set.privacy": "Privacy",
      "cm.joinHint": "One tap to sign in and share your catch",
      "cm.post": "Share your catch",
      "cm.latest": "Latest catches from the community",
      "cm.ctaLive": "Share a photo of your catch and, if you like, the spot, so other anglers can see it.",
      "cm.delete": "Delete",
      "cm.report": "Report",
      "cm.reported": "Reported, thank you.",
      "cm.posted": "Shared!",
      "cm.signinT": "Sign in",
      "cm.signinB": "Sign in to share your catch. We only keep your name and email; number and spot are optional.",
      "cm.signinFail": "Sign-in failed. Please try again.",
      "cm.signinPrivacy": "You can delete your account and all posts any time in Settings > Profile.",
      "cm.needPhoto": "Please choose a photo.",
      "cm.postFail": "Could not share. Check your connection and try again.",
      "cm.pickPhoto": "Choose photo",
      "cm.species": "Fish",
      "cm.date": "Date",
      "cm.place": "Spot",
      "cm.placeNote": "The exact location is not stored, only the spot name you type. Location data in the photo is removed before upload.",
      "cm.sending": "Sending\u2026",
      "cm.publish": "Share",
      "pf.account": "Signed in: {email}",
      "pf.signout": "Sign out",
      "pf.delAccount": "Delete account",
      "pf.delConfirm": "Sure? Tap again: account and all posts will be deleted",
      "pf.syncFail": "Could not save the profile to your account.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, stay one step ahead every trip",
      "pro.sub": "Try {n} days free, then continue yearly or monthly.",
      "pro.yearly": "Yearly",
      "pro.monthly": "Monthly",
      "pro.year": "year",
      "pro.month": "month",
      "pro.perMonth": "only {v} a month",
      "pro.vsMonthly": "{v} a year on the monthly plan",
      "pro.flex": "Cancel any month",
      "pro.value": "{m} a month: less than one box of soft baits at Decathlon ({p}). For that, the right time and the right rig every day for a whole year.",
      "pro.f.ch": "All of Switzerland: official rules for 36 lakes, closed seasons, minimum sizes",
      "pro.f.days": "10-day forecast: wind, gusts, rain, pressure hour by hour",
      "pro.f.water": "Water temperature and depth maps for 22 lakes",
      "pro.f.best": "The best bite times and target-fish analysis every day",
      "pro.f.tackle": "Tackle for the conditions: 15 methods, weight, colour, retrieve",
      "pro.f.map": "Your spot on the map, shore points and directions",
      "pro.f.log": "Catch log and a forecast that learns from your catches",
      "pro.f.community": "Community: other anglers' catches and spots",
      "pro.f.noads": "Unlimited use, no ads",
      "pro.cta": "Start {n} days free",
      "pro.soon": "The subscription starts with the App Store and Google Play launch. Until then everything is open for free.",
      "pf.createT": "Create your profile",
      "pf.createB": "Your name is enough: the app talks to you by name. Photo, number and favourite spot only if you want.",
      "pf.create": "Create",
      "pf.edit": "Edit",
      "pf.phonePublic": "visible to other anglers",
      "pf.phoneHidden": "hidden",
      "pf.needName": "Please enter your name.",
      "pf.badEmail": "The email address looks invalid.",
      "pf.badPhone": "The phone number looks invalid.",
      "pf.badPhoto": "The photo could not be read.",
      "pf.photo": "Photo",
      "pf.photoRemove": "Remove",
      "pf.name": "Name",
      "pf.email": "Email",
      "pf.phone": "Phone",
      "pf.optional": "optional",
      "pf.showPhone": "Show my number to other anglers (to fish together)",
      "pf.spot": "Favourite spot",
      "pf.useSpot": "Current spot",
      "pf.local": "Your profile is only stored on this device for now. Once accounts launch you can move it to your account.",
      "pf.save": "Save",
      "pf.cancel": "Cancel",
      "pf.delete": "Delete profile",
      "pf.askT": "Can we get to know you?",
      "pf.askB": "You have been using Bisszyt for a few days. Add your name and the app talks to you personally. Takes 10 seconds, the rest is optional.",
      "pf.later": "Not now",
      "gr.m": "Good morning, {name}",
      "gr.d": "Good afternoon, {name}",
      "gr.e": "Good evening, {name}",
      "gr.n": "Good night, {name}",
      "share.cta": "Send to a fishing friend",
      "share.text": "This app shows me the best bite time from the lake, wind and water temperature. Have a look:",
      "share.textName": "{name} recommends Bisszyt: the best bite time from lake, wind and water temperature, plus the right rig.",
      "share.copied": "Link copied",
      "cm.tab": "Community",
      "cm.dev": "Developer of the app",
      "cm.spot": "Favourite spot",
      "cm.posts": "Posts: {n}",
      "cm.verified": "Verified account",
      "cm.ctaT": "Show your catch here too",
      "cm.ctaB": "Soon everyone can open a profile: share your catch with a photo, show your favourite spot if you like and fish together with other anglers. Log your catches now already.",
      "cm.ctaBtn": "Log my catch",
      "tk.noneGood": "No method clearly fits this hour and spot; below is the least bad option.",
      "tk.weak": "Weak right now ({n})",
      "tk.fit": "Fit {n}",
      "tk.freeArtificial": "Without a permit (free angling) many lakes allow natural bait only (e.g. Bodensee, Walensee, Z\xFCrichsee). Artificial lures like jig, drop shot or spinner usually need a permit; check the lake rules.",
      "tk.freeNatural": "Natural bait: the type that free angling without a permit allows on many lakes (e.g. Bodensee, Walensee, Z\xFCrichsee); details differ by lake.",
      "tk.lakeGear": "{lake}: official tackle rules",
      "adv.c.worm": "Fresh worm or maggots",
      "adv.c.deadbait": "Small fish from the same lake (check the rules)",
      "adv.s.still": "Let it sit, move it very gently now and then"
    };
  }
});

// ../src/i18n/it.ts
var it;
var init_it = __esm({
  "../src/i18n/it.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    it = {
      "app.updated": "Aggiornato {age}",
      "app.loading": "Caricamento\u2026",
      "app.auto": "automatico ogni 10 min",
      "app.newVersion": "\xC8 disponibile una nuova versione.",
      "app.update": "Aggiorna",
      "app.refresh": "Ricarica",
      "tab.panel": "Panoramica",
      "tab.forecast": "Previsioni",
      "tab.fish": "Pesci",
      "tab.map": "Mappa",
      "tab.more": "Diario",
      "spot.select": "Scegli il posto",
      "spot.fromMap": "Scegli sulla mappa",
      "spot.main": "Halbinsel Au \xB7 Pontile",
      "err.section": "Questa sezione non \xE8 stata caricata",
      "err.retry": "Riprova",
      "time.now": "adesso",
      "time.min": "{n} min fa",
      "time.hour": "{n} h fa",
      "time.day": "{n} giorni fa",
      "day.today": "Oggi",
      "day.tomorrow": "Domani",
      "slot.sabah": "Mattina",
      "slot.ogle": "Mezzogiorno",
      "slot.os": "Pomeriggio",
      "slot.aksam": "Sera",
      "slot.past": "Passato",
      "kind.MEASURED": "Misurato",
      "kind.FORECAST": "Previsione",
      "kind.MODELLED": "Modello",
      "kind.DERIVED": "Calcolato",
      "kind.HEURISTIC": "Regola empirica",
      "kind.HISTORICAL": "Storico",
      "kind.UNAVAILABLE": "Nessun dato",
      "src.live": "aggiornato",
      "src.cached": "in cache",
      "src.error": "errore",
      "src.loading": "caricamento",
      "lvl.iyi": "Buono",
      "lvl.orta": "Medio",
      "lvl.kotu": "Scarso",
      "lvl.yok": "Nessun dato",
      "score.veryGood": "Molto buono",
      "score.good": "Buono",
      "score.ok": "Medio",
      "score.weak": "Debole",
      "score.blocked": "Non adatto",
      "dayT.veryGood": "Giornata molto buona",
      "dayT.good": "Buona giornata",
      "dayT.ok": "Giornata media",
      "dayT.weak": "Giornata debole",
      "r.wind.calm": "Calma",
      "r.wind.light": "Debole",
      "r.wind.moderate": "Moderato",
      "r.wind.fresh": "Fresco",
      "r.wind.strong": "Molto forte",
      "r.gust.ok": "Tranquillo",
      "r.gust.care": "Attenzione",
      "r.gust.hard": "Forte",
      "r.gust.danger": "Pericoloso",
      "r.rain.dry": "Asciutto",
      "r.rain.light": "Molto debole",
      "r.rain.rain": "Piovoso",
      "r.rain.heavy": "Pioggia forte",
      "r.press.falling": "In calo",
      "r.press.steady": "Stabile",
      "r.press.rising": "In forte aumento",
      "r.side.on": "dal lago verso la riva",
      "r.side.off": "da terra verso il lago",
      "r.side.cross": "lungo la riva",
      "r.noData": "Nessun dato",
      "dir.variable": "Senza direzione (molto debole)",
      "dir.0": "Da nord",
      "dir.1": "Da nord-nordest",
      "dir.2": "Da nordest",
      "dir.3": "Da est-nordest",
      "dir.4": "Da est",
      "dir.5": "Da est-sudest",
      "dir.6": "Da sudest",
      "dir.7": "Da sud-sudest",
      "dir.8": "Da sud",
      "dir.9": "Da sud-sudovest",
      "dir.10": "Da sudovest",
      "dir.11": "Da ovest-sudovest",
      "dir.12": "Da ovest",
      "dir.13": "Da ovest-nordovest",
      "dir.14": "Da nordovest",
      "dir.15": "Da nord-nordovest",
      "face.0": "nord",
      "face.1": "nord-nordest",
      "face.2": "nordest",
      "face.3": "est-nordest",
      "face.4": "est",
      "face.5": "est-sudest",
      "face.6": "sudest",
      "face.7": "sud-sudest",
      "face.8": "sud",
      "face.9": "sud-sudovest",
      "face.10": "sudovest",
      "face.11": "ovest-sudovest",
      "face.12": "ovest",
      "face.13": "ovest-nordovest",
      "face.14": "nordovest",
      "face.15": "nord-nordovest",
      "wx.clear": "Sereno",
      "wx.partly": "Parzialmente nuvoloso",
      "wx.cloud": "Coperto",
      "wx.fog": "Nebbia",
      "wx.drizzle": "Pioviggine",
      "wx.rain": "Pioggia",
      "wx.snow": "Neve",
      "wx.showers": "Rovesci",
      "wx.snowShowers": "Rovesci di neve",
      "wx.storm": "Temporale",
      "wx.variable": "Variabile",
      "wx.unknown": "Sconosciuto",
      "q.wind": "Vento",
      "q.gust": "Raffiche",
      "q.rain": "Pioggia",
      "q.pressure": "Pressione",
      "q.air": "Aria",
      "q.water": "Acqua",
      "q.waterModel": "Acqua (modello)",
      "q.feels": "percepita {v}\xB0",
      "q.cloud": "nuvole {v}%",
      "q.time": "Ora",
      "u.kmh": "km/h",
      "d.bestHour": "Ora migliore {time} \xB7 {species}",
      "d.legend.good": "Buono",
      "d.legend.ok": "Medio",
      "d.legend.weak": "Debole",
      "d.legend.none": "Non adatto / notte",
      "d.wxStrip": "Meteo per ora",
      "d.week": "10 giorni",
      "d.farNote": "Giorno lontano: solo modello ECMWF, pu\xF2 cambiare man mano che la data si avvicina. Dati aggiornati ogni 10 minuti.",
      "d.farTag": "1 modello",
      "d.hourly": "Fasce orarie",
      "d.bestTag": "Giorno migliore",
      "d.statWind": "Vento, km/h",
      "d.statGust": "Raffiche, km/h",
      "d.bySpecies": "Per specie",
      "d.nowMeasured": "Misurato {time} ({age}) \xB7 stazione {station}, {km} km",
      "d.depth": "Profondit\xE0 dal pontile verso il lago",
      "d.sources": "Fonti dei dati e aggiornamento",
      "d.danger": "{what} previsto verso le {time}.",
      "d.dangerStorm": "Temporale",
      "d.dangerGust": "Raffiche pericolose ({v} km/h)",
      "d.best.great": "Migliore {ranges}",
      "d.best.good": "Buono: {ranges}",
      "d.best.none": "Nessuna finestra chiaramente buona",
      "d.flag.storm": "rischio di temporale",
      "d.flag.gusty": "raffiche forti",
      "d.flag.rainy": "piovoso",
      "d.and": " e ",
      "slot.bestAt": "Meglio: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Pontile",
      "p.lake": "lago",
      "p.light": "Canna leggera (~30 m di lancio): fondo a circa {d} m",
      "p.heavy": "Jig pesante (~50 m di lancio): fondo a circa {d} m",
      "p.shallow": "I primi {m} m di acqua bassa non sono rilevati (meno di 5 m).",
      "p.loading": "Caricamento dati di profondit\xE0\u2026",
      "p.none": "Nessun profilo di profondit\xE0 per questo posto.",
      "h.close": "Chiudi",
      "h.why": "{label} \u2014 perch\xE9?",
      "h.model": "Modello: {m} \xB7 Il punteggio \xE8 una regola empirica, non una garanzia di cattura.",
      "h.windIs": "Il vento soffia {side}.",
      "h.lastModel": "(ultimo valore del modello)",
      "f.numbers": "Valori orari",
      "f.hideNumbers": "Nascondi valori",
      "f.colorNote": "Colore: verde buono, giallo medio, rosso scarso. Vento e raffiche in km/h, pioggia in mm/h. Tocca una riga \u2192 dettagli di quell'ora.",
      "f.models": "Quale modello viene usato?",
      "f.hideModels": "Nascondi info modello",
      "f.hours": "{n} ore",
      "f.noData": "nessun dato",
      "f.modelsNote": "Per ogni ora si usa il modello disponibile pi\xF9 preciso: {list}.",
      "fi.goodHours": "Ore buone: {ranges}",
      "fi.noGood": "Nessuna ora chiaramente buona per questa specie.",
      "fi.peak": "picco {time}",
      "fi.note": "Tocca una barra colorata \u2192 spiegazione di quell'ora. Il punteggio \xE8 una regola empirica. Hai {n} registrazioni.",
      "fi.learnOn": "Il punteggio ora tiene conto anche delle tue catture.",
      "fi.learnOff": "Dopo 20 registrazioni il punteggio inizia a imparare dalle tue catture.",
      "fi.mine": "Dal tuo diario",
      "fi.insight": "{species}: la maggior parte delle tue catture con vento {wind} km/h e di {slot} ({n} registrazioni).",
      "fi.techniques": "Tecniche per {species}",
      "hb.early": "prima mattina",
      "hb.morning": "mattina",
      "hb.noon": "mezzogiorno",
      "hb.afternoon": "pomeriggio",
      "hb.evening": "sera",
      "fx.safety": "Sicurezza",
      "fx.gust": "Raffiche",
      "fx.hours": "Orari consentiti",
      "fx.season": "Stagione",
      "fx.wind": "Vento",
      "fx.onshore": "Vento verso riva",
      "fx.offshore": "Vento da terra",
      "fx.cross": "Vento laterale",
      "fx.side": "Orientamento della riva",
      "fx.waves": "Onde",
      "fx.light": "Luce",
      "fx.pressure": "Pressione",
      "fx.water": "Temperatura dell'acqua",
      "fx.wtrend": "Tendenza dell'acqua",
      "fx.cloud": "Nuvolosit\xE0",
      "fx.rain": "Pioggia",
      "fx.depth": "Profondit\xE0",
      "fx.personal": "Le tue registrazioni",
      "fx.closed": "Periodo di divieto",
      "fd.closed": "Questa specie \xE8 ora in periodo di divieto su questo lago \u2014 rilascia subito ogni cattura.",
      "fd.protected": "Questa specie \xE8 protetta tutto l'anno su questo lago.",
      "fd.storm": "Temporale previsto \u2014 una canna in carbonio attira i fulmini, lascia la riva.",
      "fd.gustDanger": "Raffiche {v} km/h \u2014 pericoloso.",
      "fd.gustCare": "Raffiche {v} km/h \u2014 lancio e controllo difficili.",
      "fd.hours": "Fuori dagli orari di pesca consentiti su questo lago.",
      "fd.spawn": "Possibile periodo di frega \u2014 tratta i pesci con cura, valuta il rilascio.",
      "fd.season.top": "Stagione molto buona (alimentazione autunnale).",
      "fd.season.good": "Buona stagione.",
      "fd.season.weak": "Stagione debole \u2014 i pesci stanno profondi e sono lenti.",
      "fd.season.mid": "Stagione media.",
      "fd.wind.none": "Nessun dato sul vento.",
      "fd.wind.calm": "Calma ({v} km/h) \u2014 lancio facile, contatto chiaro con il fondo.",
      "fd.wind.light": "Vento debole ({v} km/h) \u2014 buono.",
      "fd.wind.fresh": "Vento fresco ({v} km/h) \u2014 il contatto col fondo con esche leggere diventa difficile.",
      "fd.wind.strong": "Vento molto forte ({v} km/h) \u2014 difficile da controllare.",
      "fd.onshore": "Il vento soffia dal lago verso la riva: i pesci foraggio vengono spinti verso riva.",
      "fd.onshoreStrong": "Forte vento verso riva: onde e spruzzi, attenzione.",
      "fd.offshore": "Il vento soffia da terra verso il lago: l'acqua sotto riva resta calma.",
      "fd.cross": "Vento laterale: leggera deriva, facile da controllare.",
      "fd.side.unknown": "Orientamento della riva sconosciuto o vento molto debole.",
      "fd.waves": "Onde stimate ~{cm} cm ({km} km di acqua libera sopravvento) \u2014 esche leggere difficili da controllare.",
      "fd.light.twilight": "Alba o crepuscolo \u2014 il momento pi\xF9 attivo.",
      "fd.light.nightZander": "Buio \u2014 ora il lucioperca caccia.",
      "fd.light.night": "Buio \u2014 questa specie caccia a vista, attivit\xE0 scarsa.",
      "fd.light.bright": "Sole forte di mezzogiorno \u2014 il lucioperca si ritira in profondit\xE0.",
      "fd.light.soft": "Giorno coperto \u2014 luce morbida.",
      "fd.press.falling": "Pressione in calo ({v} hPa / 3 h) \u2014 alimentazione prima del fronte.",
      "fd.press.rising": "Pressione in forte aumento (+{v} hPa / 3 h) \u2014 calma dopo il fronte.",
      "fd.press.post": "+{v} hPa in 24 h \u2014 dopo un fronte.",
      "fd.press.steady": "Pressione stabile.",
      "fd.water.ok": "{v} \xB0C (modello) \u2014 adatta.",
      "fd.water.out": "{v} \xB0C (modello) \u2014 fuori dall'intervallo preferito di {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Temperatura dell'acqua non disponibile.",
      "fd.wtrend.cool": "L'acqua si sta raffreddando ({v} \xB0C/giorno).",
      "fd.wtrend.warm": "L'acqua si sta scaldando (+{v} \xB0C/giorno).",
      "fd.cloud": "Cielo coperto ({v}%).",
      "fd.rain.mod": "Pioggia continua {v} mm/h \u2014 controllo dell'esca e permanenza a riva pi\xF9 difficili.",
      "fd.rain.shower": "Rovesci: aria instabile, possibili raffiche improvvise.",
      "fd.rain.risk": "Probabilit\xE0 di pioggia {v}\xA0%.",
      "fd.rain.heavy": "Pioggia forte {v} mm/h \u2014 sfavorevole per la pesca da riva.",
      "fd.rain.light": "Pioggia debole {v} mm/h \u2014 influisce poco sull'abboccata.",
      "fd.depth.none": "Nessuna acqua rilevata oltre 5 m entro la gittata.",
      "fd.depth.pike": "~{v} m entro la gittata \u2014 anche il luccio usa il bordo.",
      "fd.depth.drop": "~{v} m entro la gittata \u2014 vantaggio della scarpata.",
      "fd.personal.pos": "Hai catturato spesso in condizioni simili.",
      "fd.personal.neg": "Hai poche registrazioni in queste condizioni.",
      "m.layerMap": "Mappa",
      "m.layerAir": "Foto aerea",
      "m.layerDepth": "Profondit\xE0 (colore + isobate 10 m)",
      "m.layerHill": "Rilievo del fondale",
      "m.picked": "Punto selezionato",
      "m.checking": "verifica del cantone\u2026",
      "m.namePh": "Nome del posto (es. punta del pontile)",
      "m.save": "Salva come posto",
      "m.added": "Aggiunto e selezionato.",
      "m.spotN": "Posto {n}",
      "m.saved": "Posti salvati",
      "m.delete": "Elimina",
      "m.about": "Informazioni sui dati di profondit\xE0",
      "m.locating": "Ricerca della posizione\u2026",
      "m.noGeo": "La localizzazione non \xE8 supportata.",
      "m.geoAcc": "Precisione \xB1{m} m (la posizione resta sul dispositivo).",
      "m.geoErr": "Posizione non disponibile: {e}",
      "m.main": "Pontile Au",
      "qc.button": "Cattura",
      "qc.saved": "{species} salvato \u2014 aggiungi foto e lunghezza pi\xF9 tardi in Diario \u203A Storico.",
      "qc.failed": "Impossibile salvare: {e}",
      "sp.Egli": "Pesce persico",
      "sp.Zander": "Lucioperca",
      "sp.Hecht": "Luccio",
      "sp.Forelle": "Trota",
      "sp.Felchen": "Coregone",
      "sp.Seesaibling": "Salmerino alpino",
      "sp.\xC4sche": "Temolo",
      "sp.Di\u011Fer": "Altro",
      "mo.journal": "Catture",
      "mo.notify": "Notifiche",
      "mo.guide": "Valori",
      "mo.rules": "Regole",
      "mo.tackle": "Attrezzatura",
      "mo.reliability": "Affidabilit\xE0",
      "mo.sources": "Fonti",
      "j.new": "Nuova",
      "j.history": "Storico",
      "j.stats": "Statistiche",
      "j.count": "Numero",
      "j.length": "Lunghezza (cm)",
      "j.weight": "Peso (g)",
      "j.technique": "Tecnica (drop shot, jig\u2026)",
      "j.bait": "Esca / colore / peso",
      "j.note": "Nota",
      "j.when": "Ora (vuoto = adesso)",
      "j.photo": "Aggiungi foto",
      "j.save": "Salva",
      "j.autoNote": "Meteo, vento, pressione e temperatura dell'acqua di quell'ora vengono aggiunti automaticamente. Tutto resta solo su questo dispositivo.",
      "j.all": "Tutti",
      "j.total": "pesci in totale",
      "j.days": "giorni",
      "j.bySpecies": "Per specie",
      "j.byMonth": "Per mese",
      "j.biggest": "Pesce pi\xF9 grande",
      "j.biggestLen": "il pi\xF9 grande {cm} cm",
      "j.export": "Esporta (JSON)",
      "j.fish": "{n} pesci",
      "j.delete": "Elimina",
      "j.confirm": "S\xEC, elimina",
      "j.cancel": "Annulla",
      "j.saveFail": "Impossibile salvare: {e}",
      "n.title": "Notifiche",
      "n.homescreen": "Per le notifiche su iPhone: Safari \u2192 Condividi \u2192 Aggiungi alla schermata Home, poi apri l'app dalla schermata Home.",
      "n.unsupported": "Questo dispositivo non supporta Web Push (serve iOS 16.4 o successivo).",
      "n.storm": "Avviso di temporale e raffiche pericolose (12 ore prima)",
      "n.daily": "Ogni sera alle 19:00 \u2014 l'ora migliore di domani",
      "n.enable": "Attiva notifiche",
      "n.test": "Invia prova",
      "n.disable": "Disattiva",
      "n.on": "Attivate \u2713",
      "n.off": "Disattivate.",
      "n.testOk": "Notifica di prova inviata \u2713",
      "n.testFail": "Prova non riuscita.",
      "n.note": "Gli avvisi sono calcolati per il posto principale Au. L'avviso di temporale \xE8 una regola dell'app, non un avviso ufficiale.",
      "n.denied": "Permesso per le notifiche non concesso (Impostazioni iPhone \u2192 Notifiche \u2192 Bisszyt).",
      "n.noDevice": "Questo dispositivo o browser non supporta le notifiche.",
      "n.server": "Registrazione sul server non riuscita (HTTP {s}).",
      "g.title": "Cosa significano i valori?",
      "g.wind": "Vento 0\u201315 km/h \xE8 buono (calma compresa): lancio facile, contatto chiaro col fondo. 15\u201322 medio, oltre 22 scarso.",
      "g.gust": "Raffiche sotto 30 tranquille, 30\u201340 attenzione, oltre 40 scarso, oltre 55 pericoloso.",
      "g.dir": "Direzione = da dove viene il vento; la freccia indica dove soffia. Il vento verso riva spinge i pesci foraggio verso il pontile.",
      "g.rain": "Pioggia: sotto 0,5 mm all'ora conta come asciutto, oltre 2 mm \xE8 forte.",
      "g.press": "Pressione: stabile o in lento calo \xE8 buono; un aumento di oltre 2 hPa in 3 ore (dopo un fronte) \xE8 scarso.",
      "g.ownRules": "Questi limiti sono regole empiriche dell'app, non valori ufficiali.",
      "g.water": "Temperatura dell'acqua (preferita per specie)",
      "g.colors": "Colori del punteggio",
      "g.colorsText": "70 e oltre buono (80+ molto buono) \xB7 55\u201369 medio \xB7 sotto 55 debole \xB7 grigio: notte, fuori orario consentito o temporale",
      "g.pressRow": "stabile / in calo",
      "g.pressBad": "in forte aumento",
      "push.stormTitle": "Au: avviso di temporale",
      "push.storm": "{what}, verso le {hour}:00.",
      "push.thunder": "Temporale",
      "push.gust": "Raffiche pericolose {v} km/h",
      "push.dailyTitle": "Domani ad Au",
      "push.daily": "Domani al meglio: verso le {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Le notifiche funzionano \u2713",
      "bite.tackleFor": "Attrezzatura: {species}",
      "bite.title": "Cosa abbocca qui?",
      "bite.at": "per le {time}",
      "bite.rodYours": "La tua canna: {rod}",
      "bite.rodGeneric": "Canna consigliata: {range} g di lancio",
      "bite.why": "Perch\xE9 questa montatura?",
      "bite.others": "Altre specie",
      "leg.open": "Consentito",
      "leg.closed": "Periodo di divieto ({from}\u2013{to})",
      "leg.protected": "Protetto tutto l'anno",
      "leg.min": "min. {cm} cm",
      "leg.limit": "{n} al giorno",
      "leg.noLimit": "nessun limite giornaliero",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Colori naturali (verde, marrone, argento)",
      "adv.c.bright": "Colori vivaci (chartreuse, arancione, bianco)",
      "adv.c.dark": "Colori scuri o UV (nero, viola, UV)",
      "adv.s.slow": "Recupero molto lento, pause lunghe",
      "adv.s.normal": "Ritmo normale, brevi pause",
      "adv.s.fast": "Recupero pi\xF9 veloce e vivace",
      "adv.l.steel": "Terminale in acciaio o titanio (almeno 7 kg) obbligatorio",
      "adv.l.fluoroZ": "Terminale in fluorocarbon 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Terminale in fluorocarbon 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m di profondit\xE0 entro la gittata: pi\xF9 pesante per arrivare al fondo.",
      "adv.r.wind": "Vento {w} km/h: pi\xF9 pesante contro la deriva del filo.",
      "adv.r.calm": "Calma: pi\xF9 leggero, presentazione pi\xF9 naturale.",
      "adv.r.dark": "Buio: una sagoma scura si vede meglio.",
      "adv.r.lowlight": "Poca luce o acqua torbida: i colori vivaci risaltano.",
      "adv.r.clear": "Luminoso e limpido: i colori naturali spaventano meno.",
      "q.leader": "Terminale",
      "q.colour": "Colore",
      "q.speed": "Recupero",
      "q.weight": "Peso",
      "sg.title": "Pesci del lago",
      "sg.lake": "Lago",
      "sg.where": "Dove?",
      "sg.how": "Come si pesca",
      "sg.bait": "Esche e montatura",
      "sg.best": "Periodo migliore",
      "sg.rules": "Regola del lago di Zurigo",
      "sg.catch": "Catture dei pescatori 2024: lago di Zurigo {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Fonte: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, rapporto annuale 2024.",
      "sg.general": "I consigli si basano sull'esperienza generale di pesca (regole empiriche), senza garanzia.",
      "sg.photo": "Foto: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Dettagli",
      "sg.egli.where": "Rive sassose, pali dei pontili e bordi delle alghe vicino a riva; pi\xF9 profondo in inverno (10\u201330 m).",
      "sg.egli.how": "Piccolo jig, drop shot o piccolo cucchiaino vicino al fondo con brevi saltelli.",
      "sg.egli.bait": "Shad o verme 5\u20137 cm; 5\u201314 g; terminale in fluorocarbon 0,20\u20130,25 mm.",
      "sg.egli.best": "Autunno (settembre\u2013novembre), alba e crepuscolo.",
      "sg.zander.where": "Scarpate profonde e strutture sul fondo, di giorno 10\u201325 m; pi\xF9 in alto al crepuscolo e di notte.",
      "sg.zander.how": "Jig pesante, recupero a gradini lungo il fondo; le abboccate arrivano di solito in caduta.",
      "sg.zander.bait": "Shad 10\u201312 cm, testina 14\u201328 g; terminale in fluorocarbon 0,28\u20130,30 mm.",
      "sg.zander.best": "Autunno; alba, crepuscolo e giornate nuvolose e ventose.",
      "sg.hecht.where": "Bordi di alghe e canneti, pontili, passaggi dall'acqua bassa a quella profonda.",
      "sg.hecht.how": "Spinner, ondulanti, jerkbait o grandi shad con velocit\xE0 variabile.",
      "sg.hecht.bait": "Esche 10\u201320 cm, 15\u201340 g; terminale in acciaio o titanio obbligatorio.",
      "sg.hecht.best": "Autunno e inizio inverno; tutto il giorno, soprattutto con cielo coperto.",
      "sg.forelle.where": "Acqua libera vicino ai branchi di pesce foraggio, negli strati freschi e profondi; in primavera vicino alla superficie.",
      "sg.forelle.how": "Lanci lunghi da riva con ondulanti o wobbler; si cattura soprattutto a traina dalla barca.",
      "sg.forelle.bait": "Ondulanti 10\u201325 g, wobbler sottili; terminale in fluorocarbon 0,25\u20130,30 mm.",
      "sg.forelle.best": "Primavera (fuori dal periodo di divieto); giornate fresche e nuvolose.",
      "sg.felchen.where": "Acqua libera, 5\u201340 m di profondit\xE0 secondo la stagione; a volte in superficie a caccia di insetti.",
      "sg.felchen.how": "Soprattutto pesca verticale dalla barca con la \xABHegene\xBB (camolera); difficile da riva.",
      "sg.felchen.bait": "Piccole ninfe, filo sottile 0,12\u20130,16 mm, vetta sensibile.",
      "sg.felchen.best": "Primavera ed estate; giornate calme senza vento.",
      "sg.seesaibling.where": "Acqua fredda e profonda, di solito sotto i 20 m.",
      "sg.seesaibling.how": "Pesca verticale profonda o traina; raramente da riva.",
      "sg.seesaibling.bait": "Piccolo ondulante, pilker o ninfa; attrezzatura fine.",
      "sg.seesaibling.best": "Fine inverno e primavera (fuori dal periodo di divieto).",
      "sg.aesche.where": "Acque correnti, pulite e fredde; rara nel lago.",
      "sg.aesche.how": "Protetto tutto l'anno nel lago di Zurigo \u2014 rilascia subito e con cura.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Aggiungi ai preferiti",
      "fav.remove": "Rimuovi dai preferiti",
      "fav.title": "Preferiti",
      "fav.here": "Sei qui",
      "m.nearYou": "Posto salvato pi\xF9 vicino: {name} ({d} m)",
      "m.follow": "Segui la mia posizione",
      "tab.guide": "Guida ai pesci",
      "fi.tabHours": "Giorno per giorno",
      "leg.unknown": "Nessuna regola indicata per questo lago",
      "leg.lakeNone": "Questo posto non \xE8 su un lago supportato.",
      "leg.noteLake": "Regole {lake} ({stand}). Altri laghi hanno regole diverse.",
      "leg.limitNA": "limite giornaliero non indicato nel documento",
      "sp.Tr\xFCsche": "Bottatrice",
      "sp.Rotauge": "Triotto",
      "sp.Rotfeder": "Scardola",
      "sp.Brachsmen": "Abramide",
      "sp.Schleie": "Tinca",
      "sp.Karpfen": "Carpa",
      "sp.Alet": "Cavedano",
      "sp.Hasel": "Leucisco",
      "sp.Laube": "Alborella",
      "sp.Kaulbarsch": "Acerina",
      "sp.Wels": "Siluro",
      "sp.Barbe": "Barbo",
      "sp.Sonnenbarsch": "Persico sole",
      "sg.truesche.where": "Fondo profondo e freddo; in inverno pi\xF9 vicino a riva.",
      "sg.truesche.how": "Pesca a fondo di notte con verme o striscia di pesce.",
      "sg.truesche.best": "Inverno (dicembre\u2013febbraio), di notte.",
      "sg.rotauge.where": "Branchi vicino a riva, lungo le alghe e i pontili.",
      "sg.rotauge.how": "Galleggiante con amo piccolo, bigattino, pane o mais.",
      "sg.rotauge.best": "Primavera e autunno, tutto il giorno.",
      "sg.rotfeder.where": "Zone di riva basse, con alghe e soleggiate, vicino alla superficie.",
      "sg.rotfeder.how": "Galleggiante leggero, pane o bigattino in superficie.",
      "sg.rotfeder.best": "Estate, giornate calde e calme.",
      "sg.brachsmen.where": "Piane pi\xF9 profonde con fondo morbido.",
      "sg.brachsmen.how": "Feeder o pesca a fondo con pastura; verme, bigattino, mais.",
      "sg.brachsmen.best": "Fine estate e autunno, sera e notte.",
      "sg.schleie.where": "Canneti e alghe, zone basse e fangose.",
      "sg.schleie.how": "Galleggiante appena sopra il fondo; verme o mais.",
      "sg.schleie.best": "Inizio estate, molto presto al mattino.",
      "sg.karpfen.where": "Baie basse che si scaldano e bordi delle alghe.",
      "sg.karpfen.how": "Pesca a fondo (hair rig), mais o boilie; pazienza.",
      "sg.karpfen.best": "Maggio\u2013settembre, notti calde.",
      "sg.alet.where": "Strutture di riva, pontili e foci dei torrenti.",
      "sg.alet.how": "Galleggiante con pane o piccolo spinner.",
      "sg.alet.best": "Dalla primavera all'autunno.",
      "sg.hasel.where": "Vicino a riva in acqua corrente o mossa.",
      "sg.hasel.how": "Galleggiante fine, bigattino.",
      "sg.hasel.best": "Primavera e autunno.",
      "sg.laube.where": "Grandi branchi in superficie, intorno ai pontili.",
      "sg.laube.how": "Galleggiante leggerissimo, amo piccolissimo, bigattino; si cattura anche come pesce esca.",
      "sg.laube.best": "Estate, tutto il giorno.",
      "sg.kaulbarsch.where": "Fondo, sassi e pali dei pontili; insieme al persico.",
      "sg.kaulbarsch.how": "Piccolo drop shot o verme sotto il galleggiante.",
      "sg.kaulbarsch.best": "Tutto l'anno, soprattutto in autunno.",
      "sg.wels.where": "Buche profonde, porti e intorno alle strutture.",
      "sg.wels.how": "Attrezzatura pesante; pesce esca morto o grossa esca da fondo; filo robusto.",
      "sg.wels.best": "Notti d'estate.",
      "sg.barbe.where": "Corrente su ghiaia; soprattutto alle foci (Obersee).",
      "sg.barbe.how": "Pesca a fondo; verme o formaggio.",
      "sg.barbe.best": "Estate, la sera.",
      "sg.sonnenbarsch.where": "Riva bassa, calda e con alghe.",
      "sg.sonnenbarsch.how": "Piccolo galleggiante e verme.",
      "sg.sonnenbarsch.best": "Estate.",
      "sg.present": "Specie documentate in questo lago",
      "sg.minor": "Altre specie documentate di poco interesse per i pescatori: {list}",
      "sg.noRule": "Nessuna regola specifica per questa specie in questa fonte",
      "sg.rigs": "Montature adatte",
      "sg.fish": "Pesci",
      "sg.tackle": "Montature",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Shad in gomma su amo piombato, fatto saltellare sul fondo.",
      "rig.jig.use": "5\u201328 g; shad piccolo per il persico, grande per lucioperca/luccio.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Piombo all'estremit\xE0, amo 20\u201360 cm pi\xF9 in alto; l'esca vibra appena sopra il fondo.",
      "rig.dropshot.use": "Piombo 7\u201320 g, esca morbida 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Piombo scorrevole, perlina e girella; un terminale lungo lascia l'esca libera.",
      "rig.carolina.use": "10\u201325 g, terminale 60\u2013100 cm; buono con vento fresco.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Piombo a ogiva davanti all'esca, punta dell'amo nascosta nell'esca; antialga.",
      "rig.texas.use": "7\u201314 g; tra sassi e alghe.",
      "rig.spinner.name": "Spinner / ondulante",
      "rig.spinner.what": "Esca metallica rotante od ondulante; attira con vibrazioni e riflessi.",
      "rig.spinner.use": "5\u201330 g; recupero costante o con pause.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Imitazione di pesce rigida, galleggiante o affondante; la paletta regola la profondit\xE0.",
      "rig.wobbler.use": "7\u201315 cm; terminale in acciaio per il luccio.",
      "rig.pose.name": "Galleggiante",
      "rig.pose.what": "Il galleggiante tiene l'esca alla profondit\xE0 scelta e segnala l'abboccata.",
      "rig.pose.use": "Filo sottile, amo piccolo; bigattino, verme, pane, mais.",
      "rig.grund.name": "Fondo / feeder",
      "rig.grund.what": "Un piombo o un pasturatore resta sul fondo e l'esca aspetta l\xEC.",
      "rig.grund.use": "Abramide, carpa, bottatrice, barbo; con pastura.",
      "rig.hegene.name": "Hegene (camolera)",
      "rig.hegene.what": "Diverse piccole ninfe su una lenza, mosse lentamente in verticale.",
      "rig.hegene.use": "Coregone e salmerino; soprattutto dalla barca.",
      "rig.koederfisch.name": "Pesce esca morto",
      "rig.koederfisch.what": "Pesce esca morto su galleggiante o a fondo; per i predatori.",
      "rig.koederfisch.use": "Luccio, lucioperca, siluro; terminale in acciaio (luccio).",
      "tg.label": "Pesce bersaglio",
      "tg.all": "Tutti",
      "why.title": "Perch\xE9?",
      "why.best": "Ora migliore per {species} alle {time}: ",
      "why.minus": "Contro: ",
      "pot.go": "Vai a questo posto",
      "pot.calc": "Calcolo\u2026",
      "rng.wind": "buono 0\u201315",
      "rng.gust": "buono < 30",
      "rng.rain": "buono < 0,5 mm/h",
      "rng.water": "buono {lo}\u2013{hi} \xB0C",
      "jr.quick": "Registrazione rapida",
      "jr.quickHint": "Tocca una specie \u2014 ora, luogo e meteo vengono salvati automaticamente.",
      "jr.edit": "Modifica",
      "jr.save": "Salva modifiche",
      "jr.added": "{species} salvato.",
      "jr.details": "Aggiungi dettagli",
      "jr.rod": "Canna",
      "jr.rodNone": "Non scelta",
      "jr.myRods": "La mia attrezzatura",
      "jr.rodAdd": "Aggiungi attrezzatura",
      "jr.rodName": "Nome (es. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Facoltativo: aggiungi la tua attrezzatura per vedere quale canna ha preso cosa.",
      "jr.photoRemove": "Rimuovi foto",
      "jr.empty": "Ancora nessuna registrazione. Tocca una specie qui sopra per registrare il primo pesce.",
      "jr.byRod": "Per canna",
      "hl.ok": "Controllo dati: tutti i {n} controlli superati",
      "hl.warn": "Controllo dati: {n} avviso/i \u2014 usa con cautela i valori interessati",
      "hl.what": "A ogni arrivo di dati i valori vengono controllati per intervalli plausibili, attualit\xE0 e coerenza tra previsione e misura; i valori non validi vengono scartati. Il server esegue lo stesso controllo ogni ora.",
      "hl.device": "Controlli su questo dispositivo",
      "hl.server": "Controllo del server",
      "hl.serverNA": "Nessun controllo del server ancora disponibile.",
      "hl.title": "Controllo dati",
      "fd.gustFeel": "Raffiche {v} km/h \u2014 il filo fa pancia, le abboccate si sentono male.",
      "fd.waves.high": "Onde stimate ~{cm} cm ({km} km di acqua libera) \u2014 difficile da riva con attrezzatura leggera.",
      "fd.onshoreNeutral": "Vento verso riva; il vantaggio svanisce quando crescono le onde.",
      "jr.blank": "Oggi niente pesci",
      "jr.blankHours": "Quante ore?",
      "jr.blankSaved": "Uscita a vuoto salvata ({h} h).",
      "jr.blankWhy": "Registra anche i giorni a vuoto: l'app impara quali condizioni non hanno funzionato.",
      "jr.official": "Questo diario resta su questo dispositivo e non sostituisce la statistica di cattura ufficiale del cantone. Se il cantone richiede la notifica delle catture, falla anche per la via ufficiale.",
      "jr.officialApp": "App ufficiale del cantone",
      "jr.noFish": "Nessun pesce",
      "jr.hours": "{h} h",
      "m.layerOsm": "Pontili e posti di pesca (OSM)",
      "m.osmFishing": "Posto di pesca (OSM)",
      "m.osmPier": "Pontile (OSM)",
      "m.outsideCH": "Questo punto sembra essere fuori dalla Svizzera.",
      "m.autoName": "Riva {lake}",
      "m.geoDenied": "Accesso alla posizione negato. iPhone: Impostazioni \u203A Privacy \u203A Localizzazione \u203A Safari \u203A \xABMentre usi l'app\xBB.",
      "m.searchPh": "Cerca luogo o lago (es. Spiez, Thunersee)",
      "m.noResult": "Nessun risultato.",
      "m.canton": "Cantone {c}",
      "m.depthHere": "profondit\xE0 (swissBATHY3D)",
      "m.noDepthHere": "nessun rilievo qui (terra o meno di 5 m)",
      "m.onWater": "Questo punto \xE8 sul lago, a {m} m dalla riva. Salvando viene spostato sulla riva pi\xF9 vicina.",
      "m.addedSnapped": "Aggiunto e selezionato. Punto spostato sulla riva pi\xF9 vicina ({m} m).",
      "m.noDepthShort": "nessuna mappa di profondit\xE0",
      "m.resolving": "Verifica delle fonti di dati per questo punto\u2026",
      "m.notLake": "Questo punto non \xE8 entro 600 m da un lago. Le previsioni meteo funzionano; acqua, profondit\xE0 e regole qui non sono disponibili (fiumi non ancora supportati).",
      "m.hintCH": "Tocca la mappa, cerca un luogo o usa la tua posizione. Puoi salvare posti ovunque in Svizzera; ogni posto mostra quali dati sono disponibili.",
      "m.aboutCH": "Contorni dei laghi: UFAM/swisstopo VECTOR25. Profondit\xE0: swisstopo swissBATHY3D (22 laghi rilevati, solo oltre ~5 m). Temperatura dell'acqua: Eawag Alplakes (modello 3D o 1D). Livello: UFAM. Vento misurato: stazione MeteoSvizzera pi\xF9 vicina.",
      "m.osmNote": "I punti arancioni sono dati della comunit\xE0 OpenStreetMap (pontili, posti di pesca). Accesso e permesso di pesca non verificati \u2014 controlla sul posto.",
      "rg.lake": "Lago",
      "rg.max": "profondit\xE0 max {m} m",
      "rg.noLake": "Nessun lago vicino",
      "rg.forecast": "Previsioni meteo",
      "rg.forecastV": "MeteoSvizzera ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Vento misurato",
      "rg.windV": "Stazione {name} \xB7 {km} km",
      "rg.windNone": "Nessuna stazione entro 30 km \u2014 solo previsione",
      "rg.water": "Temperatura dell'acqua",
      "rg.water3d": "Modello 3D Eawag (per questo punto)",
      "rg.water1d": "Modello 1D Eawag (media del lago)",
      "rg.waterNone": "Nessun modello per questo lago",
      "rg.level": "Livello dell'acqua",
      "rg.levelV": "Misura UFAM \xB7 {name}",
      "rg.levelNominal": "Non misurato \u2014 nominale {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Mappa di profondit\xE0",
      "rg.depthYes": "swissBATHY3D disponibile",
      "rg.depthNo": "Nessuna profondit\xE0 rilevata per questo punto",
      "rg.shore": "Orientamento della riva",
      "rg.shoreV": "guarda il lago a {deg}\xB0 (dal contorno)",
      "rg.rules": "Regole di pesca",
      "rg.rulesYes": "Verificate alla fonte ({stand})",
      "rg.rulesNo": "Non ancora verificate nell'app \u2014 segui le regole cantonali",
      "bs.title": "Migliori posti da riva su questo lago",
      "bs.pier": "Pontile",
      "bs.shore": "Riva {lake}",
      "bs.shoreShort": "Riva",
      "bs.depth": "{d} m entro il lancio",
      "bs.faces": "guarda verso {dir}",
      "bs.none": "Per quest'ora non \xE8 stato possibile calcolare un posto da riva adatto.",
      "bs.note": "Calcolato per l'ora scelta: orientamento della riva e percorso del vento sul lago (onde) dal contorno del lago, profondit\xE0 swissBATHY3D se disponibile, previsioni meteo. I pontili provengono da OpenStreetMap. Accesso, terreni privati, zone protette e permesso di pescare dai pontili non verificati \u2014 controlla sul posto.",
      "cp.0": "nord",
      "cp.1": "nordest",
      "cp.2": "est",
      "cp.3": "sudest",
      "cp.4": "sud",
      "cp.5": "sudovest",
      "cp.6": "ovest",
      "cp.7": "nordovest",
      "lr.conflict": "Fonti in contrasto",
      "lr.closedNow": "Ora in periodo di divieto",
      "lr.noMin": "nessuna misura minima",
      "lr.noClosed": "nessun periodo di divieto",
      "lr.perDay": "{n} al giorno",
      "lr.noLimit": "nessun limite giornaliero",
      "lr.source": "Fonte ufficiale",
      "lr.notes": "Note della fonte (testo originale)",
      "lr.notesHint": "Citazioni dal testo ufficiale e note di ricerca; in parte in tedesco/inglese, non tradotte.",
      "lr.hAny": "Nessun limite orario nella fonte",
      "lr.hWindow": "Consentito {s1}\u2013{s2} con l'ora legale \xB7 {w1}\u2013{w2} con l'ora solare",
      "lr.hSun": "Da {b} min prima dell'alba a {a} min dopo il tramonto",
      "lr.hSun0": "Dall'alba al tramonto",
      "lr.hBan": "{f}\u2013{to}: vietato {a}\u2013{b}",
      "lr.hBanAll": "Tutto l'anno: vietato {a}\u2013{b}",
      "lr.hours": "Orari",
      "lr.hoursNA": "Nella fonte non \xE8 stata trovata una regola sugli orari per questo lago.",
      "lr.hoursApp": "l'app segna queste ore come \xABnon consentito\xBB",
      "lr.free": "Riva senza patente",
      "lr.freeYes": "Libera (con condizioni)",
      "lr.freeNo": "Patente obbligatoria",
      "lr.freeNA": "Non verificato",
      "lr.patent": "Patente",
      "lr.buy": "Pagina di vendita ufficiale",
      "lr.sanaYes": "Obbligatorio",
      "lr.sanaNo": "Non obbligatorio",
      "lr.sanaNA": "Dipende dalla patente / non verificato",
      "lr.gear": "Regole sull'attrezzatura",
      "lr.open": "Punti aperti ({n})",
      "lr.sources": "Fonti ({n})",
      "lr.disclaimer": "Valori tratti da testi ufficiali e mostrati con la fonte (ricerca 04.11.2026). Fa sempre fede il testo attuale del cantone; zone protette e di divieto (mappe) non sono incluse qui.",
      "lr.notInApp": "Le regole per {lake} non sono ancora verificate nell'app. Leggi la pagina di pesca del cantone prima di pescare.",
      "lr.noLakeHere": "Il posto selezionato non \xE8 su un lago.",
      "lr.federal": "Base federale (tutta la Svizzera)",
      "lr.federalText": "OLFP: anguilla (Aal) e savetta (Nase) non possono essere catturate. Attestato di competenza SaNa obbligatorio per le patenti annuali. Pesci esca vivi solo dove il cantone lo consente; ami con ardiglione solo per titolari SaNa e solo dove il cantone lo consente. Misure minime: trota 35 cm (laghi grandi sotto 800 m, altrove 22), salmerino 22, coregone 25, temolo 28 cm \u2014 i cantoni possono essere pi\xF9 severi.",
      "leg.lakeNoneCH": "Nessuna regola verificata nell'app per questo posto \u2014 segui le regole cantonali.",
      "sg.presentSrc": "Specie documentate in questo lago ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Elenco delle specie di questo lago non verificato. Sono mostrate le specie citate nelle regole cantonali \u2014 non significa che siano presenti nel lago.",
      "sg.notCaught": "non catturato nel censimento",
      "sg.rulesFrom": "Regole: {lake} ({stand}). Dettagli e fonti: {path}.",
      "w.title": "Sappi quando abboccano.",
      "w.lead": "Valutazione ora per ora per la tua riva in Svizzera \u2014 dati ufficiali, con fonti.",
      "w.b1": "Fasce orarie: vento, raffiche, onde, pioggia, luce e pressione valutati insieme",
      "w.b2": "Misure: stazione MeteoSvizzera pi\xF9 vicina, livello UFAM, temperatura dell'acqua Eawag",
      "w.b3": "Mappa di profondit\xE0 (swissBATHY3D) e i migliori posti da riva del lago",
      "w.b4": "Regole con fonte ufficiale per 36 laghi; ci\xF2 che non \xE8 verificato \xE8 segnalato chiaramente",
      "w.gps": "Usa la mia posizione",
      "w.map": "Scegli sulla mappa o per nome",
      "w.skip": "Continua con il posto di esempio (Au, lago di Zurigo)",
      "w.noLakeNear": "Nessun lago entro 600 m. Scegli una riva sulla mappa.",
      "w.honest": "Il punteggio di abboccata \xE8 una stima, non una garanzia. Fanno sempre fede le regole attuali del cantone.",
      "d.noteNoLake": "Questo punto non \xE8 sulla riva di un lago: vale solo la previsione meteo.",
      "d.noteNoRules": "{lake}: regole ed elenco delle specie non verificati nell'app. Il punteggio usa meteo e orientamento della riva; specie ipotizzate persico/luccio.",
      "d.noteNoSpecies": "{lake}: il testo ufficiale non ha regole per specie e l'elenco delle specie non \xE8 verificato. Punteggio calcolato ipotizzando persico/luccio.",
      "d.noteSpecies": "L'elenco delle specie di questo lago non si basa su un censimento (specie dalle regole cantonali).",
      "d.dayOver": "Oggi non restano ore consentite",
      "d.dayClosed": "Nessuna ora consentita in questo giorno",
      "dayT.window": "Una breve finestra buona",
      "rng.rainMax": "max {max} mm/h",
      "lr.oldText": "Nota: il testo ufficiale pi\xF9 recente trovato \xE8 {stand} (prima del 2024). Potrebbe esistere una versione pi\xF9 recente \u2014 verifica presso il cantone.",
      "set.theme": "Tema colori",
      "th.alpine": "Mattino alpino",
      "th.lagoon": "Laguna",
      "th.sunset": "Tramonto",
      "th.glacier": "Ghiacciaio",
      "th.classic": "Classico",
      "set.title": "Impostazioni",
      "nav.go": "Indicazioni",
      "tr.title": "Pressione e vento \xB7 3 giorni",
      "tr.hint": "Tocca o scorri sul grafico per leggere i valori.",
      "set.lang": "Lingua",
      "rules.protected": "Protetto",
      "t.length": "Lunghezza",
      "t.cast": "Peso di lancio",
      "t.suits": "Adatta per: {list}",
      "t.note": "Non superare il peso di lancio massimo; per il luccio usa sempre un terminale in acciaio.",
      "v.title": "Verifica delle previsioni (rispetto alla misura di W\xE4denswil)",
      "v.loading": "Caricamento\u2026",
      "v.err": "Dati di verifica non disponibili: {e}",
      "v.empty": "Dati non ancora sufficienti ({s} previsioni, {o} misure). I dati vengono raccolti ogni ora.",
      "v.model": "Modello",
      "v.lead": "Anticipo",
      "v.mae": "Errore medio",
      "v.bias": "Distorsione",
      "v.dir": "Errore di direzione",
      "v.note": "Errore = previsione \u2212 misura (km/h). L'errore di direzione \xE8 circolare; ore sotto 3,6 km/h escluse. La stazione a terra non rappresenta esattamente il porto.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Fonti dei dati",
      "s.labels": "Ogni valore \xE8 etichettato con la sua origine: Misurato \xB7 Previsione \xB7 Modello \xB7 Calcolato \xB7 Regola empirica \xB7 Storico \xB7 Nessun dato. I dati mancanti non vengono mai inventati.",
      "s.version": "Versione {v} \xB7 build {d}",
      "moon.0": "Luna nuova",
      "moon.1": "Luna crescente",
      "moon.2": "Primo quarto",
      "moon.3": "Gibbosa crescente",
      "moon.4": "Luna piena",
      "moon.5": "Gibbosa calante",
      "moon.6": "Ultimo quarto",
      "moon.7": "Luna calante",
      "rod.bigl": "Carbonio Toray 40T \xB7 mulinello 2000, frizione 6 kg, 5+1 cuscinetti \xB7 trecciato 8 capi 0,14 mm",
      "rod.wxm": "Carbonio 30T + 24T, azione moderate fast \xB7 10 anelli Seaguide \xB7 mulinello 4000, frizione 9 kg, 5,2:1",
      "rod.biglFor": "Jig per persico, drop shot, Carolina, Texas, jig leggero per lucioperca",
      "rod.wxmFor": "Jig pesanti, lucioperca, esche da luccio (con terminale in acciaio)",
      "ta.title": "Obiettivo: {species}",
      "ta.compare": "Quale pesce cercare oggi?",
      "ta.compareNote": "Tocca \u2192 analisi dettagliata per quel pesce. Il punteggio \xE8 una regola empirica.",
      "ta.noWindow": "nessuna finestra chiaramente buona",
      "ta.verdict": "Valutazione",
      "ta.peak": "meglio alle {time} ({s})",
      "ta.when": "Ore buone",
      "ta.depth": "Profondit\xE0",
      "ta.depthV": "in questa stagione di solito {a}\u2013{b} m di giorno, {c}\u2013{d} m all'alba/al crepuscolo",
      "ta.reachOk": "da qui ~{d} m raggiungibili entro il lancio",
      "ta.reachNo": "da qui solo ~{d} m entro il lancio \u2014 scegli una riva/un pontile pi\xF9 profondo",
      "ta.reachNA": "profondit\xE0 di questo punto non rilevata",
      "ta.waterIn": "nell'intervallo preferito ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "sotto l'intervallo preferito ({lo}\u2013{hi} \xB0C) \u2014 recupera lentamente",
      "ta.waterWarm": "sopra l'intervallo preferito ({lo}\u2013{hi} \xB0C) \u2014 pesca pi\xF9 profondo",
      "ta.legal": "Regola",
      "ta.note": "Gli intervalli di profondit\xE0 e temperatura sono esperienza generale di pesca (regola empirica), non misurati per questo lago.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "Shad 5\u20137 cm, testina 5\u201312 g, amo #2\u20131/0",
      "techR.e-jig": "Lascia toccare il fondo, 1\u20132 brevi saltelli, di nuovo a fondo; quasi tutte le abboccate arrivano in discesa.",
      "techW.e-jig": "Il metodo per tutte le stagioni; sassi, gradini e scarpate.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Piombo 7\u201314 g in fondo, amo #4\u2013#1 20\u201350 cm sopra, esca sottile 5\u20138 cm",
      "techR.e-dropshot": "Piombo sul fondo; fai vibrare l'esca sul posto, trascina pochi cm, lunghe pause.",
      "techW.e-dropshot": "Acqua fredda e punti profondi e calmi; tra i migliori per il persico in inverno.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "Piombo scorrevole 10\u201320 g + perlina + girella, terminale fluorocarbon 60\u2013100 cm, esca 5\u20137 cm",
      "techR.e-carolina": "Trascina lentamente sul fondo con pause; l'esca fluttua dietro il piombo.",
      "techW.e-carolina": "Con vento e per cercare su ampi fondali piatti.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "Piombo a ogiva 7\u201314 g, amo offset nascosto nell'esca (antialga)",
      "techR.e-texas": "Brevi saltelli tra sassi e alghe, sopra gli ostacoli.",
      "techW.e-texas": "Estate e autunno, bassi fondali con alghe e sassi.",
      "tech.e-spinner": "Rotante / piccolo cucchiaino",
      "techS.e-spinner": "Rotante misura 1\u20133 o ondulante 5\u201312 g",
      "techR.e-spinner": "Recupero regolare con cambi di velocit\xE0; la paletta deve girare.",
      "techW.e-spinner": "Persico attivo in acqua calda; riva bassa, mattina e sera.",
      "tech.e-crank": "Piccolo crankbait",
      "techS.e-crank": "Crankbait 4\u20137 cm a immersione bassa o media",
      "techR.e-crank": "Recupero regolare, tocca i sassi, brevi pause.",
      "techW.e-crank": "Acqua calda, bassi fondali e bordi.",
      "tech.e-pose": "Galleggiante + verme",
      "techS.e-pose": "Galleggiante sottile (peso di lancio 7\u201312 g), amo #8\u2013#12, verme o bigattini poco sopra il fondo",
      "techR.e-pose": "Lascia ferma l'esca; quando il galleggiante affonda aspetta qualche secondo, poi ferra.",
      "techW.e-pose": "Esca naturale; funziona anche in acqua fredda e con tempo calmo.",
      "tech.z-jig": "Jig (lucioperca)",
      "techS.z-jig": "Shad 10\u201312 cm, testina 14\u201328 g",
      "techR.z-jig": "A passi con contatto col fondo: 2 giri di mulinello, lascia cadere; le abboccate arrivano in discesa.",
      "techW.z-jig": "Scarpate profonde, sera e notte; periodo migliore l'autunno.",
      "tech.z-dropshot": "Drop shot (lucioperca)",
      "techS.z-dropshot": "Piombo 10\u201320 g, amo #1\u20132/0, esca sottile 7\u201310 cm, terminale 30\u201360 cm",
      "techR.z-dropshot": "Muovi molto lentamente sul posto, lunghe pause.",
      "techW.z-dropshot": "Acqua fredda, lucioperca profondo di giorno.",
      "tech.z-wobbler": "Minnow sottile (notte)",
      "techS.z-wobbler": "Minnow sottile 9\u201313 cm a bassa immersione",
      "techR.z-wobbler": "Recupero lentissimo e regolare lungo la riva bassa.",
      "techW.z-wobbler": "Di notte e al crepuscolo il lucioperca sale nel basso; stagione calda.",
      "tech.z-deadbait": "Pesce morto (fondo)",
      "techS.z-deadbait": "Pesce esca morto, piombo scorrevole 15\u201330 g, terminale fluorocarbon, amo #1\u20132/0",
      "techR.z-deadbait": "Lascialo sul fondo con filo lento; all'abboccata concedi qualche secondo.",
      "techW.z-deadbait": "Sera e notte, acqua fredda; le regole sul pesce esca cambiano da lago a lago.",
      "tech.h-shad": "Shad grande (luccio)",
      "techS.h-shad": "Shad 10\u201318 cm, testina 15\u201330 g, terminale d'acciaio",
      "techR.h-shad": "A contatto col fondo o ondulato a mezz'acqua, con pause.",
      "techW.h-shad": "Autunno e inverno, scarpate pi\xF9 profonde.",
      "tech.h-spinner": "Rotante / ondulante (luccio)",
      "techS.h-spinner": "Rotante grande misura 4\u20135 o ondulante 15\u201330 g, terminale d'acciaio",
      "techR.h-spinner": "Regolare lungo il bordo delle alghe, con qualche strappo.",
      "techW.h-spinner": "Stagione calda, riva bassa e con alghe.",
      "tech.h-jerk": "Jerkbait / minnow",
      "techS.h-jerk": "Jerkbait o minnow 10\u201315 cm, terminale d'acciaio",
      "techR.h-jerk": "Strappi ritmici e pause; quasi tutte le abboccate arrivano in pausa.",
      "techW.h-jerk": "Tarda primavera e autunno, bordi poco profondi.",
      "tech.h-deadbait": "Pesce morto (galleggiante)",
      "techS.h-deadbait": "Pesce esca morto sotto galleggiante, terminale d'acciaio, montatura con ancorette",
      "techR.h-deadbait": "Lascialo al bordo delle alghe; quando il galleggiante parte aspetta poco, poi ferra.",
      "techW.h-deadbait": "Acqua fredda e inverno; le regole sul pesce esca cambiano da lago a lago.",
      "tk.r.tooShallow": "Solo ~{d} m a portata di lancio: questo metodo richiede almeno {need} m.",
      "tk.r.deepShallowLure": "~{d} m di profondit\xE0: questa esca poco profonda funziona solo sul bordo.",
      "tk.r.deepGood": "~{d} m di profondit\xE0 a portata: buono per un metodo a fondo.",
      "tk.r.coldSlow": "Acqua {t} \xB0C: pesci lenti, presentazione lenta avvantaggiata.",
      "tk.r.coldFast": "Acqua {t} \xB0C: le esche veloci rendono poco in acqua fredda.",
      "tk.r.coolSlow": "Acqua {t} \xB0C: presentazione lenta un po' migliore.",
      "tk.r.coolFast": "Acqua {t} \xB0C: un po' fredda per esche veloci.",
      "tk.r.warmFast": "Acqua {t} \xB0C: pesci attivi, le esche veloci funzionano.",
      "tk.r.warmSlow": "Acqua {t} \xB0C: presentazione lentissima meno necessaria in acqua calda.",
      "tk.r.noTemp": "Temperatura dell'acqua sconosciuta: non valutata.",
      "tk.r.windHard": "Vento {w} km/h: controllo del filo difficile con questo metodo.",
      "tk.r.windGood": "Vento {w} km/h: un metodo pesante a fondo regge bene il vento.",
      "tk.r.calmFinesse": "Calma: ideale per una presentazione fine.",
      "tk.r.nightMethod": "Buio: \xE8 un metodo notturno.",
      "tk.r.nightOnly": "Di giorno: questo metodo rende al buio.",
      "tk.r.lightBad": "Debole con questa luce: le esche visive di notte servono poco.",
      "tk.r.lowLight": "Poca luce: buon momento per le esche in movimento.",
      "tk.r.season": "Metodo noto ed efficace in questa stagione.",
      "tk.r.baitRule": "Pesce esca: il vivo \xE8 vietato in molti laghi e anche il morto \xE8 regolato; controlla le regole del lago.",
      "tk.alts": "Altri metodi adatti",
      "bd.all": "Mostra tutti i {n} traguardi",
      "cm.todayOne": "1 cattura oggi",
      "cm.foryou": "Per te",
      "cm.todayT": "Dove abboccano?",
      "cm.todayN": "{n} catture oggi",
      "cm.question": "Domanda",
      "cm.answer": "Rispondi",
      "cm.reply": "Rispondi",
      "cm.replyingTo": "Risposta a {name}",
      "cm.kindCatch": "Cattura",
      "cm.kindQ": "Domanda a tutti",
      "cm.qLabel": "La tua domanda",
      "cm.qPh": "es. Cosa funziona per il persico al {lake} adesso?",
      "cm.qSend": "Chiedi",
      "cm.qShort": "Scrivi la domanda un po\u2019 pi\xF9 precisa (min. 8 caratteri).",
      "cm.act.reply": "{name} ti ha risposto:",
      "cm.act.mention": "{name} ti ha menzionato:",
      "cm.act.post": "{name} ha condiviso una cattura",
      "n.social": "Community: Petri Heil, commenti, follower (max. 2 al giorno)",
      "push.s.title": "Community Bisszyt",
      "push.s.likes": "{n}\xD7 Petri Heil per la tua cattura",
      "push.s.comments": "{n} nuovi commenti",
      "push.s.follows": "{n} nuovi follower",
      "push.s.post1": "{name} ha condiviso una cattura",
      "push.s.posts": "{n} nuove catture da chi segui",
      "bd.title": "Traguardi ({n}/{all})",
      "bd.records": "I tuoi record",
      "bd.patterns": "Le tue abitudini",
      "bd.first": "Prima cattura",
      "bd.first.d": "Petri Heil \u2013 l\u2019inizio!",
      "bd.fish10": "10 pesci",
      "bd.fish10.d": "A due cifre.",
      "bd.fish50": "50 pesci",
      "bd.fish50.d": "Pescatore da riva esperto.",
      "bd.species3": "3 specie",
      "bd.species3.d": "Versatile.",
      "bd.species5": "5 specie",
      "bd.species5.d": "Collezionista di specie.",
      "bd.days10": "10 giorni di pesca",
      "bd.days10.d": "La costanza paga.",
      "bd.days30": "30 giorni di pesca",
      "bd.days30.d": "Il lago ti conosce.",
      "bd.early": "Mattiniero",
      "bd.early.d": "Cattura prima delle 7.",
      "bd.late": "Pescatore serale",
      "bd.late.d": "Cattura dopo le 20.",
      "bd.bigEgli": "Persico 30 cm+",
      "bd.bigEgli.d": "Un esemplare!",
      "bd.bigHecht": "Luccio 70 cm+",
      "bd.bigHecht.d": "Rispetto!",
      "bd.bigZander": "Lucioperca 60 cm+",
      "bd.bigZander.d": "Maestro dell\u2019occhio di vetro.",
      "bd.honest": "Diario onesto",
      "bd.honest.d": "5 giornate a vuoto annotate \u2013 cos\xEC l\u2019app impara di pi\xF9.",
      "bd.photos": "Fotografo",
      "bd.photos.d": "5 catture con foto.",
      "bite.more": "Altro: perch\xE9, alternative, regole",
      "cm.postGone": "Questo post non \xE8 pi\xF9 disponibile.",
      "cm.blocked": "Bloccato \u2013 non vedrai pi\xF9 questa persona.",
      "cm.activity": "Attivit\xE0",
      "cm.following": "Seguiti",
      "cm.allFish": "Tutti i pesci",
      "cm.top": "Catture della settimana",
      "cm.followEmpty": "Ancora vuoto. Tocca un profilo \u2192 \xABSegui\xBB per vedere qui le sue catture.",
      "cm.rulesT": "Regole della community",
      "cm.rule1": "Solo foto tue e catture vere.",
      "cm.rule2": "Rispetto: niente insulti, odio o molestie \u2013 tolleranza zero.",
      "cm.rule3": "Rispetta periodi di divieto, misure minime e leggi \u2013 nessun post che mostri violazioni.",
      "cm.rule4": "Niente pubblicit\xE0, spam o dati privati di altri.",
      "cm.rule5": "Segnala con \xAB\xB7\xB7\xB7\xBB: esaminiamo le segnalazioni entro 24 ore e rimuoviamo contenuti e account che violano le regole. Puoi bloccare chiunque.",
      "cm.rulesOk": "Accetto",
      "cm.water": "Acqua",
      "cm.air": "Aria",
      "cm.wind": "Vento",
      "cm.linkCopied": "Link copiato",
      "cm.share": "Condividi",
      "cm.block": "Blocca",
      "cm.unblock": "Sblocca",
      "cm.blockedInfo": "Hai bloccato questa persona.",
      "cm.offensive": "Niente insulti per favore \u2013 il testo non \xE8 stato inviato.",
      "cm.catches": "catture",
      "cm.followers": "follower",
      "cm.followingN": "seguiti",
      "cm.follow": "Segui",
      "cm.unfollow": "Segui gi\xE0 \u2713",
      "cm.noActivity": "Ancora niente. Condividi una cattura \u2013 qui vedrai Petri Heil, commenti e follower.",
      "cm.act.like": "{name} dice Petri Heil",
      "cm.act.comment": "{name} ha commentato:",
      "cm.act.follow": "{name} ha iniziato a seguirti",
      "cm.method": "Metodo",
      "cm.condAdd": "Mostra condizioni",
      "set.support": "Aiuto e contatto",
      "set.supportB": "Domande, errori o un problema nella community? Scrivici.",
      "sp.Aal": "Anguilla",
      "sp.Nase": "Naso",
      "sp.Regenbogenforelle": "Trota iridea",
      "am.title": "La mia pesca",
      "am.intro": "Perch\xE9 ogni consiglio sia adatto a te: con o senza patente, i tuoi metodi, i tuoi pesci, le tue canne.",
      "am.open": "Adatta la mia pesca (patente, metodi, canne)",
      "am.permitT": "Patente",
      "am.permitQ": "Sul {lake} pesco:",
      "am.patent": "con patente",
      "am.free": "senza patente",
      "am.unknown": "non so",
      "am.withPatent": "con patente",
      "am.withoutPatent": "senza patente (pesca libera)",
      "am.onlyPatent": "Sul {lake} si pu\xF2 pescare solo con la patente (niente pesca libera per adulti).",
      "am.freeUnclear": "Se sul {lake} si possa pescare senza patente non \xE8 chiaro nei testi ufficiali (non verificato). Calcoliamo quindi con la patente.",
      "am.buy": "Compra la patente per il {lake}",
      "am.f.rods": "al massimo {n} canna",
      "am.f.barbless": "amo singolo senza ardiglione",
      "am.f.float": "galleggiante fisso obbligatorio",
      "am.f.noLures": "niente esche artificiali (niente siliconiche, jig, cucchiaini, minnow)",
      "am.f.luresUnverified": "esche artificiali: non regolate nel testo ufficiale (non verificato) \u2013 senza patente non le consigliamo",
      "am.f.noBaitfish": "niente pesci esca",
      "am.f.flies": "mosche consentite",
      "am.f.card": "serve la tessera gratuita per la pesca libera",
      "am.freeRulesHere": "Senza patente sul {lake}:",
      "am.hidden": "Nascosti: {n}",
      "am.hiddenFree": "qui non consentito senza patente",
      "am.hiddenUnverified": "non verificato senza patente",
      "am.noneFree": "Senza patente sul {lake} non resta per il {species} nessun metodo sicuramente consentito.",
      "am.noneMethod": "Con i metodi scelti non c'\xE8 una montatura adatta per il {species}.",
      "am.tryEgli": "Consiglio: il persico con esche naturali (verme sotto il galleggiante) si pesca senza patente \u2013 scegli il persico come pesce obiettivo in alto.",
      "am.yourRod": "Adatto alla tua canna: {rod}",
      "am.methodsT": "Con cosa peschi?",
      "am.m.natural": "Esche naturali",
      "am.md.natural": "Verme, bigattino, pastella \u2013 sotto il galleggiante o a fondo",
      "am.m.soft": "Siliconiche & jig",
      "am.md.soft": "Testa piombata con esca siliconica",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Esche dure",
      "am.md.hard": "Cucchiaino, ondulante, minnow, jerkbait",
      "am.m.deadbait": "Pesce esca",
      "am.md.deadbait": "pesce esca morto (dove consentito)",
      "am.targetsT": "I tuoi pesci sul {lake}",
      "am.noScore": "Per questo pesce non calcoliamo ancora l'orario di abboccata; le regole valgono comunque.",
      "am.rodsT": "Le mie canne",
      "am.rodsB": "Con il peso di lancio Bisszyt ti dice quale canna usare oggi.",
      "am.from": "da g",
      "am.to": "a g",
      "am.private": "Tutto qui resta sul tuo telefono e non \xE8 visibile a nessuno.",
      "tech.e-grund": "Montatura a fondo + verme",
      "techS.e-grund": "Piombo scorrevole 10\u201325 g, terminale 50\u201380 cm, amo singolo n. 8\u201310, verme o bigattini a fondo",
      "techR.e-grund": "Attendere con lenza leggermente tesa; alle piccole tocche dare un po' di filo, poi ferrare.",
      "techW.e-grund": "Esca naturale a fondo; buona con vento e acqua profonda vicino a riva.",
      "gate.tomorrow": "domani",
      "w.start": "Si parte",
      "w.step": "Passo {n} di 3",
      "w.free": "Senza account e senza carta \u2013 provalo e basta.",
      "w.invited": "Invito attivo (codice {code}): al tuo primo pagamento ricevi CHF 5 di credito per l'attrezzatura.",
      "w.spotT": "Dove peschi?",
      "w.spotB": "Cerchiamo la riva pi\xF9 vicina e calcoliamo subito con i dati in tempo reale.",
      "w.fishT": "Cosa peschi?",
      "w.fishB": "Ti mostriamo prima orari e montature per questo pesce. Puoi cambiarlo in qualsiasi momento.",
      "w.fishAll": "Tutto ci\xF2 che abbocca",
      "w.nameL": "Come ti chiamiamo? (facoltativo)",
      "w.namePh": "Nome",
      "w.go": "Mostra il mio orario di abboccata",
      "w.nameWhy": "Solo il tuo nome, perch\xE9 Bisszyt ti saluti. Resta sul tuo telefono.",
      "tour.hi": "Ciao {name}!",
      "tour.1t": "Questo \xE8 il tuo punteggio di abboccata.",
      "tour.1b": "Da 0 a 100: quanto abboccano oggi nel tuo posto. Vento, pressione, luce, temperatura dell'acqua e periodi di divieto sono gi\xE0 considerati.",
      "tour.2t": "Le ore migliori",
      "tour.2b": "Verde significa: vai. Tocca un giorno o un'ora per vedere perch\xE9.",
      "tour.3t": "Cosa mettere sulla canna",
      "tour.3b": "La montatura giusta per temperatura dell'acqua, vento e pesce \u2013 con peso, profondit\xE0 e ritmo. Basta tirare a indovinare a riva.",
      "tour.4t": "Quanto \xE8 profondo davanti a te",
      "tour.4b": "Il profilo di profondit\xE0 dalla riva verso il lago: vedi quanto lanciare per raggiungere la scarpata.",
      "tour.5t": "Catture da tutta la Svizzera",
      "tour.5b": "Nella community vedi cosa hanno preso gli altri oggi \u2013 e mostri la tua cattura.",
      "tour.6t": "Non perdere mai pi\xF9 il momento migliore",
      "tour.6b": "Ti scriviamo la sera prima di una buona giornata e ti avvisiamo in caso di tempesta \u2013 con il tuo nome, senza pubblicit\xE0.",
      "tour.home": "Consiglio: in Safari tocca Condividi \u203A \xABAggiungi alla schermata Home\xBB. Cos\xEC Bisszyt si apre come un'app e pu\xF2 ricordarti il momento migliore.",
      "tour.next": "Avanti",
      "tour.skip": "Salta",
      "tour.done": "Si parte",
      "tour.later": "Pi\xF9 tardi",
      "tour.notif": "S\xEC, avvisami",
      "tour.notifFail": "Non \xE8 stato possibile attivare le notifiche. Le trovi nelle impostazioni.",
      "trial.inviteT": "{name}, prova Bisszyt gratis per {n} giorni",
      "trial.inviteT0": "Prova Bisszyt gratis per {n} giorni",
      "trial.used": "Hai usato Bisszyt per {n} giorni.",
      "trial.catches": "Nel diario: {n}.",
      "trial.inviteB": "Oggi CHF 0. Poi da {y} al mese (abbonamento annuale). Te lo ricordiamo 2 giorni prima della fine; disdici con un tocco.",
      "trial.preview": "Ancora {n} giorni tutto aperto \u2013 anche senza prova.",
      "trial.preview1": "Oggi \xE8 ancora tutto aperto senza prova.",
      "trial.inviteBtn": "Vedi la prova gratuita di {n} giorni",
      "gate.kickerName": "Gr\xFCezi {name}! Oggi nel tuo posto:",
      "gate.keep": "Con la prova gratuita si continua senza interruzioni.",
      "pro.terms": "La prova dura {n} giorni; se disdici prima non paghi nulla. L'abbonamento si rinnova automaticamente ed \xE8 disdicibile in qualsiasi momento: in Bisszyt in Impostazioni \u203A Bisszyt Pro \u203A Gestisci abbonamento (se acquistato nell'App Store o su Google Play, l\xEC).",
      "push.stormTitleS": "{spot}: allerta tempesta",
      "push.stormN": "{name}, attenzione: {what} verso le {hour}:00.",
      "push.dailyTitleS": "Domani: {spot}",
      "push.dailyN": "{name}, domani il meglio verso le {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, le notifiche funzionano \u2713",
      "mail.subject": "Il tuo link di accesso a Bisszyt",
      "mail.body": "Tocca il pulsante per accedere a Bisszyt. Il link vale 15 minuti e una sola volta.",
      "mail.button": "Accedi a Bisszyt",
      "mail.ignore": "Non l'hai chiesto tu? Ignora semplicemente questa e-mail.",
      "cm.emailLabel": "E-mail",
      "cm.emailSend": "Invia link di accesso",
      "cm.emailSent": "Link inviato. Apri l'e-mail su questo dispositivo e tocca il pulsante.",
      "cm.emailFail": "Invio non riuscito. Riprova pi\xF9 tardi.",
      "cm.emailMany": "Troppi tentativi. Riprova tra 15 minuti.",
      "cm.or": "oppure",
      "cm.loginOk": "Hai effettuato l'accesso.",
      "cm.loginBad": "Questo link \xE8 scaduto o \xE8 gi\xE0 stato usato.",
      "shop.payMixed": "Paga: {w} portafoglio + {c} carta",
      "adm.st.new": "Nuovo",
      "adm.st.ordered": "Ordinato",
      "adm.st.shipped": "Spedito",
      "adm.st.cancelled": "Annullato",
      "trial.ends": "La prova gratuita finisce {day}; poi inizia l'abbonamento: {price}. Se non lo vuoi, puoi disdire oggi.",
      "pro.tl.day5B": "Te lo ricordiamo nell'app 2 giorni prima della fine",
      "ch.made": "Fatta per i laghi svizzeri",
      "cm.allCH": "Tutta la Svizzera",
      "cm.emptyFeed": "Ancora nessun post. Condividi la prima cattura!",
      "cm.like": "Petri Heil",
      "cm.comments": "Commenti",
      "cm.showComments": "Commenti ({n})",
      "cm.loadMore": "Carica altro",
      "cm.featured": "Profilo in evidenza",
      "cm.menu": "Opzioni",
      "cm.noComments": "Ancora nessun commento. Scrivi il primo.",
      "cm.writeComment": "Scrivi un commento\u2026",
      "cm.send": "Invia",
      "cm.noPosts": "Ancora nessun post.",
      "cm.caption": "Descrizione",
      "cm.captionPh": "Come l'hai presa? Esca, ora, meteo\u2026",
      "cm.length": "Lunghezza (cm)",
      "jr.shareCommunity": "Condividi nella community",
      "im.title": "Invitare conviene: il calcolo",
      "im.friends": "Amici",
      "im.monthlyPlan": "Piano mensile",
      "im.yearlyPlan": "Piano annuale",
      "im.sets": "Esempio: 10 amici sul piano mensile valgono {n} set drop shot da {set} all'anno.",
      "im.note": "15 % per pagamento: {m} sul mensile, {y} sull'annuale. Solo quando il tuo amico paga davvero.",
      "adm.orders": "Ordini ({n})",
      "adm.none": "Ancora nessun ordine.",
      "shop.walletHas": "Nel tuo portafoglio: {v}",
      "shop.payWallet": "Paga con il portafoglio: {v}",
      "shop.ordered": "Ordine ricevuto. Lo ordiniamo da Decathlon e lo spediamo al tuo indirizzo.",
      "shop.orderFail": "Ordine non riuscito. Controlla l'indirizzo e riprova.",
      "shop.a.name": "Nome e cognome",
      "shop.a.street": "Via e numero",
      "shop.a.zip": "NPA",
      "shop.a.city": "Localit\xE0",
      "qc.petri": "Petri Heil, {name}! Fallo vedere a un amico pescatore.",
      "qc.petri0": "Petri Heil! Fallo vedere a un amico pescatore.",
      "wl.title": "Il mio portafoglio",
      "wl.pitch": "Invita amici pescatori: a ogni loro pagamento il 15 % va nel tuo portafoglio. Lo usi per ordinare attrezzatura.",
      "wl.yourCode": "Il tuo codice invito",
      "wl.invite": "Invita un amico",
      "wl.active": "amici attivi",
      "wl.perMonth": "al mese ora",
      "wl.pending": "in attesa",
      "wl.toOrder": "Ancora {v} al primo ordine (minimo CHF 30)",
      "wl.canOrder": "Puoi ordinare con il portafoglio",
      "wl.codePh": "Codice invito (se ce l'hai)",
      "wl.redeem": "Usa",
      "wl.claimed": "Codice aggiunto, grazie!",
      "wl.rules": "Il credito viene aggiunto solo nei giorni in cui il tuo amico paga ed \xE8 utilizzabile dopo 14 giorni. Un pagamento rimborsato annulla il credito. Il saldo non viene pagato in contanti, si usa per l'attrezzatura. Guadagni solo dalle persone che hai invitato direttamente.",
      "wl.shareText": "{name} ti invita su Bisszyt: l'ora migliore in base a lago, vento e temperatura dell'acqua. Il mio codice: {code}",
      "wl.st.none": "non iniziato",
      "wl.st.trial": "in prova",
      "wl.st.active": "attivo",
      "wl.st.past_due": "pagamento in sospeso",
      "wl.st.canceled": "terminato",
      "wl.e.code": "Codice non valido.",
      "wl.e.already": "Hai gi\xE0 un codice invito.",
      "wl.e.too_late": "Un codice si pu\xF2 aggiungere solo entro 7 giorni dalla registrazione.",
      "wl.e.already_paying": "Dopo l'abbonamento non si pu\xF2 aggiungere un codice.",
      "wl.e.unknown": "Codice non trovato.",
      "wl.e.self": "Non puoi usare il tuo codice.",
      "pro.tl.today": "Oggi",
      "pro.tl.todayB": "Tutto aperto, CHF 0",
      "pro.tl.day5": "Giorno 5",
      "pro.tl.day7": "Giorno 7",
      "pro.tl.day7B": "Inizia l'abbonamento: {v}; disdici quando vuoi",
      "pro.manage": "Gestisci abbonamento",
      "pro.fail": "Qualcosa \xE8 andato storto. Riprova.",
      "gate.kicker": "Gr\xFCezi! Oggi al tuo posto:",
      "gate.window": "Ora migliore {w}",
      "gate.noWindow": "Oggi nessuna finestra chiaramente buona",
      "gate.score": "Voto del giorno {n}/100",
      "shop.title": "Set di montature",
      "shop.intro": "Tutto ci\xF2 che serve a un metodo, in una lista. I prodotti vengono ordinati per te da Decathlon Svizzera e spediti al tuo indirizzo.",
      "shop.setFor": "Set per {tech}",
      "shop.partsOnly": "Solo accessori",
      "shop.complete": "Con canna + mulinello",
      "shop.view": "Vedi da Decathlon",
      "shop.add": "Aggiungi al carrello",
      "shop.added": "Aggiunto al carrello",
      "shop.cart": "Carrello",
      "shop.clear": "Svuota",
      "shop.total": "Totale",
      "shop.left": "Ancora {v} per ordinare (minimo CHF 30)",
      "shop.ready": "Pronto per ordinare",
      "shop.order": "Ordina",
      "shop.soon": "Ordine, portafoglio e pagamento aprono con il lancio su App Store / Google Play.",
      "shop.note": "Prezzi da decathlon.ch al {date}, possono cambiare; vale il prezzo al momento dell'ordine. Le immagini sono disegni del tipo di articolo, non foto.",
      "shop.patent": "Le esche artificiali richiedono la patente in molti laghi; controlla le regole del lago.",
      "shop.openSet": "Set per questo metodo: {v}",
      "shop.myRods": "Le mie canne",
      "gk.rod": "Canna: lancia l'esca e trasmette l'abboccata",
      "gk.reel": "Mulinello: tiene il filo e recupera il pesce",
      "gk.braid": "Trecciato: senza elasticit\xE0, l'abboccata arriva diretta",
      "gk.fluoro": "Terminale fluorocarbon: quasi invisibile in acqua",
      "gk.dsweight": "Piombo drop shot: tiene la montatura sul fondo",
      "gk.hook": "Ami: per drop shot e wacky",
      "gk.softbait": "Esca siliconica: imita un pesciolino",
      "gk.jighead": "Testina: peso e amo in uno",
      "gk.leader": "Cavetto d'acciaio: indispensabile contro i denti del luccio",
      "gk.shadset": "Esche siliconiche gi\xE0 montate",
      "set.privacy": "Privacy",
      "cm.joinHint": "Un tocco per accedere e condividere la tua cattura",
      "cm.post": "Condividi la cattura",
      "cm.latest": "Ultime catture della community",
      "cm.ctaLive": "Condividi la foto della cattura e, se vuoi, il posto, cos\xEC gli altri pescatori la vedono.",
      "cm.delete": "Elimina",
      "cm.report": "Segnala",
      "cm.reported": "Segnalato, grazie.",
      "cm.posted": "Condiviso!",
      "cm.signinT": "Accedi",
      "cm.signinB": "Accedi per condividere la cattura. Salviamo solo nome ed e-mail; numero e posto sono facoltativi.",
      "cm.signinFail": "Accesso non riuscito. Riprova.",
      "cm.signinPrivacy": "Puoi eliminare l'account e tutti i post in qualsiasi momento in Impostazioni > Profilo.",
      "cm.needPhoto": "Scegli una foto.",
      "cm.postFail": "Impossibile condividere. Controlla la connessione e riprova.",
      "cm.pickPhoto": "Scegli foto",
      "cm.species": "Pesce",
      "cm.date": "Data",
      "cm.place": "Posto",
      "cm.placeNote": "La posizione esatta non viene salvata, solo il nome del posto che scrivi. I dati di posizione della foto vengono rimossi prima dell'invio.",
      "cm.sending": "Invio\u2026",
      "cm.publish": "Condividi",
      "pf.account": "Accesso: {email}",
      "pf.signout": "Esci",
      "pf.delAccount": "Elimina account",
      "pf.delConfirm": "Sicuro? Tocca di nuovo: account e tutti i post saranno eliminati",
      "pf.syncFail": "Impossibile salvare il profilo nell'account.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, un passo avanti a ogni uscita",
      "pro.sub": "Prova {n} giorni gratis, poi continua annuale o mensile.",
      "pro.yearly": "Annuale",
      "pro.monthly": "Mensile",
      "pro.year": "anno",
      "pro.month": "mese",
      "pro.perMonth": "solo {v} al mese",
      "pro.vsMonthly": "{v} l'anno con il piano mensile",
      "pro.flex": "Disdici ogni mese",
      "pro.value": "{m} al mese: meno di una scatola di esche siliconiche da Decathlon ({p}). In cambio, ogni giorno per un anno il momento e la montatura giusti.",
      "pro.f.ch": "Tutta la Svizzera: regole ufficiali di 36 laghi, periodi di divieto, misure minime",
      "pro.f.days": "Previsioni a 10 giorni: vento, raffiche, pioggia, pressione ora per ora",
      "pro.f.water": "Temperatura dell'acqua e carta delle profondit\xE0 per 22 laghi",
      "pro.f.best": "Ogni giorno le ore migliori e l'analisi del pesce obiettivo",
      "pro.f.tackle": "Attrezzatura per le condizioni: 15 metodi, peso, colore, recupero",
      "pro.f.map": "Il tuo posto sulla mappa, punti di riva e percorso",
      "pro.f.log": "Diario delle catture e previsione che impara dalle tue catture",
      "pro.f.community": "Community: catture e posti degli altri pescatori",
      "pro.f.noads": "Uso illimitato, senza pubblicit\xE0",
      "pro.cta": "Inizia {n} giorni gratis",
      "pro.soon": "L'abbonamento parte con il lancio su App Store e Google Play. Fino ad allora tutto \xE8 aperto gratis.",
      "pf.createT": "Crea il tuo profilo",
      "pf.createB": "Basta il nome: l'app ti chiama per nome. Foto, numero e posto preferito solo se vuoi.",
      "pf.create": "Crea",
      "pf.edit": "Modifica",
      "pf.phonePublic": "visibile agli altri pescatori",
      "pf.phoneHidden": "nascosto",
      "pf.needName": "Inserisci il tuo nome.",
      "pf.badEmail": "L'indirizzo e-mail non sembra valido.",
      "pf.badPhone": "Il numero di telefono non sembra valido.",
      "pf.badPhoto": "Impossibile leggere la foto.",
      "pf.photo": "Foto",
      "pf.photoRemove": "Rimuovi",
      "pf.name": "Nome",
      "pf.email": "E-mail",
      "pf.phone": "Telefono",
      "pf.optional": "facoltativo",
      "pf.showPhone": "Mostra il mio numero agli altri pescatori (per pescare insieme)",
      "pf.spot": "Posto preferito",
      "pf.useSpot": "Posto attuale",
      "pf.local": "Per ora il profilo \xE8 salvato solo su questo dispositivo. Quando arriveranno gli account potrai trasferirlo.",
      "pf.save": "Salva",
      "pf.cancel": "Annulla",
      "pf.delete": "Elimina profilo",
      "pf.askT": "Ci conosciamo?",
      "pf.askB": "Usi Bisszyt da qualche giorno. Con il tuo nome l'app ti parla in modo personale. 10 secondi, il resto \xE8 facoltativo.",
      "pf.later": "Non ora",
      "gr.m": "Buongiorno, {name}",
      "gr.d": "Buon pomeriggio, {name}",
      "gr.e": "Buonasera, {name}",
      "gr.n": "Buonanotte, {name}",
      "share.cta": "Invia a un amico pescatore",
      "share.text": "Con questa app vedo l'ora migliore in base a lago, vento e temperatura dell'acqua. Guarda:",
      "share.textName": "{name} ti consiglia Bisszyt: l'ora migliore in base a lago, vento e temperatura dell'acqua, e la montatura giusta.",
      "share.copied": "Link copiato",
      "cm.tab": "Community",
      "cm.dev": "Sviluppatore dell'app",
      "cm.spot": "Posto preferito",
      "cm.posts": "Post: {n}",
      "cm.verified": "Account verificato",
      "cm.ctaT": "Mostra anche la tua cattura qui",
      "cm.ctaB": "Presto ognuno potr\xE0 aprire un profilo: condividere la cattura con una foto, mostrare se vuole il posto preferito e pescare insieme ad altri pescatori. Registra gi\xE0 ora le tue catture.",
      "cm.ctaBtn": "Registra la cattura",
      "tk.noneGood": "Nessun metodo si adatta davvero a quest'ora e a questo punto; sotto la scelta meno peggiore.",
      "tk.weak": "Debole ora ({n})",
      "tk.fit": "Adatto {n}",
      "tk.freeArtificial": "Senza patente (pesca libera) molti laghi permettono solo esche naturali (es. Bodensee, Walensee, Z\xFCrichsee). Esche artificiali come jig, drop shot o rotanti richiedono di solito la patente; controlla le regole del lago.",
      "tk.freeNatural": "Esca naturale: il tipo che la pesca libera senza patente permette in molti laghi (es. Bodensee, Walensee, Z\xFCrichsee); i dettagli cambiano da lago a lago.",
      "tk.lakeGear": "{lake}: regole ufficiali sull'attrezzatura",
      "adv.c.worm": "Verme fresco o bigattini",
      "adv.c.deadbait": "Pesciolini dello stesso lago (controlla le regole)",
      "adv.s.still": "Lascia ferma, muovi appena ogni tanto"
    };
  }
});

// ../src/i18n/fr.ts
var fr;
var init_fr = __esm({
  "../src/i18n/fr.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    fr = {
      "app.updated": "Mis \xE0 jour {age}",
      "app.loading": "Chargement\u2026",
      "app.auto": "auto toutes les 10 min",
      "app.newVersion": "Une nouvelle version est disponible.",
      "app.update": "Mettre \xE0 jour",
      "app.refresh": "Actualiser",
      "tab.panel": "Aper\xE7u",
      "tab.forecast": "Pr\xE9visions",
      "tab.fish": "Poissons",
      "tab.map": "Carte",
      "tab.more": "Journal",
      "spot.select": "Choisir le coin",
      "spot.fromMap": "Choisir sur la carte",
      "spot.main": "Halbinsel Au \xB7 Ponton",
      "err.section": "Cette section n'a pas pu \xEAtre charg\xE9e",
      "err.retry": "R\xE9essayer",
      "time.now": "\xE0 l'instant",
      "time.min": "il y a {n} min",
      "time.hour": "il y a {n} h",
      "time.day": "il y a {n} jours",
      "day.today": "Aujourd'hui",
      "day.tomorrow": "Demain",
      "slot.sabah": "Matin",
      "slot.ogle": "Midi",
      "slot.os": "Apr\xE8s-midi",
      "slot.aksam": "Soir",
      "slot.past": "Pass\xE9",
      "kind.MEASURED": "Mesur\xE9",
      "kind.FORECAST": "Pr\xE9vision",
      "kind.MODELLED": "Mod\xE8le",
      "kind.DERIVED": "Calcul\xE9",
      "kind.HEURISTIC": "R\xE8gle empirique",
      "kind.HISTORICAL": "Historique",
      "kind.UNAVAILABLE": "Pas de donn\xE9es",
      "src.live": "\xE0 jour",
      "src.cached": "en cache",
      "src.error": "erreur",
      "src.loading": "chargement",
      "lvl.iyi": "Bon",
      "lvl.orta": "Moyen",
      "lvl.kotu": "Mauvais",
      "lvl.yok": "Pas de donn\xE9es",
      "score.veryGood": "Tr\xE8s bon",
      "score.good": "Bon",
      "score.ok": "Moyen",
      "score.weak": "Faible",
      "score.blocked": "Pas adapt\xE9",
      "dayT.veryGood": "Tr\xE8s bonne journ\xE9e",
      "dayT.good": "Bonne journ\xE9e",
      "dayT.ok": "Journ\xE9e moyenne",
      "dayT.weak": "Journ\xE9e faible",
      "r.wind.calm": "Calme",
      "r.wind.light": "Faible",
      "r.wind.moderate": "Mod\xE9r\xE9",
      "r.wind.fresh": "Frais",
      "r.wind.strong": "Tr\xE8s fort",
      "r.gust.ok": "Tranquille",
      "r.gust.care": "Prudence",
      "r.gust.hard": "Fortes",
      "r.gust.danger": "Dangereuses",
      "r.rain.dry": "Sec",
      "r.rain.light": "Tr\xE8s faible",
      "r.rain.rain": "Pluvieux",
      "r.rain.heavy": "Forte pluie",
      "r.press.falling": "En baisse",
      "r.press.steady": "Stable",
      "r.press.rising": "En forte hausse",
      "r.side.on": "du lac vers la rive",
      "r.side.off": "de la terre vers le lac",
      "r.side.cross": "le long de la rive",
      "r.noData": "Pas de donn\xE9es",
      "dir.variable": "Sans direction (tr\xE8s faible)",
      "dir.0": "Du nord",
      "dir.1": "Du nord-nord-est",
      "dir.2": "Du nord-est",
      "dir.3": "De l'est-nord-est",
      "dir.4": "De l'est",
      "dir.5": "De l'est-sud-est",
      "dir.6": "Du sud-est",
      "dir.7": "Du sud-sud-est",
      "dir.8": "Du sud",
      "dir.9": "Du sud-sud-ouest",
      "dir.10": "Du sud-ouest",
      "dir.11": "De l'ouest-sud-ouest",
      "dir.12": "De l'ouest",
      "dir.13": "De l'ouest-nord-ouest",
      "dir.14": "Du nord-ouest",
      "dir.15": "Du nord-nord-ouest",
      "face.0": "nord",
      "face.1": "nord-nord-est",
      "face.2": "nord-est",
      "face.3": "est-nord-est",
      "face.4": "est",
      "face.5": "est-sud-est",
      "face.6": "sud-est",
      "face.7": "sud-sud-est",
      "face.8": "sud",
      "face.9": "sud-sud-ouest",
      "face.10": "sud-ouest",
      "face.11": "ouest-sud-ouest",
      "face.12": "ouest",
      "face.13": "ouest-nord-ouest",
      "face.14": "nord-ouest",
      "face.15": "nord-nord-ouest",
      "wx.clear": "D\xE9gag\xE9",
      "wx.partly": "Partiellement nuageux",
      "wx.cloud": "Couvert",
      "wx.fog": "Brouillard",
      "wx.drizzle": "Bruine",
      "wx.rain": "Pluie",
      "wx.snow": "Neige",
      "wx.showers": "Averses",
      "wx.snowShowers": "Averses de neige",
      "wx.storm": "Orage",
      "wx.variable": "Variable",
      "wx.unknown": "Inconnu",
      "q.wind": "Vent",
      "q.gust": "Rafales",
      "q.rain": "Pluie",
      "q.pressure": "Pression",
      "q.air": "Air",
      "q.water": "Eau",
      "q.waterModel": "Eau (mod\xE8le)",
      "q.feels": "ressenti {v}\xB0",
      "q.cloud": "nuages {v}\xA0%",
      "q.time": "Heure",
      "u.kmh": "km/h",
      "d.bestHour": "Meilleure heure {time} \xB7 {species}",
      "d.legend.good": "Bon",
      "d.legend.ok": "Moyen",
      "d.legend.weak": "Faible",
      "d.legend.none": "Pas adapt\xE9 / nuit",
      "d.wxStrip": "M\xE9t\xE9o par heure",
      "d.week": "10 jours",
      "d.farNote": "Jour lointain : mod\xE8le ECMWF seul, peut changer \xE0 l'approche de la date. Donn\xE9es actualis\xE9es toutes les 10 minutes.",
      "d.farTag": "1 mod\xE8le",
      "d.hourly": "Moments de la journ\xE9e",
      "d.bestTag": "Meilleur jour",
      "d.statWind": "Vent, km/h",
      "d.statGust": "Rafales, km/h",
      "d.bySpecies": "Par esp\xE8ce",
      "d.nowMeasured": "Mesur\xE9 {time} ({age}) \xB7 station {station}, {km} km",
      "d.depth": "Profondeur du ponton vers le lac",
      "d.sources": "Sources des donn\xE9es et actualit\xE9",
      "d.danger": "{what} attendu vers {time}.",
      "d.dangerStorm": "Orage",
      "d.dangerGust": "Rafales dangereuses ({v} km/h)",
      "d.best.great": "Meilleur {ranges}",
      "d.best.good": "Bon : {ranges}",
      "d.best.none": "Pas de cr\xE9neau clairement bon",
      "d.flag.storm": "risque d'orage",
      "d.flag.gusty": "fortes rafales",
      "d.flag.rainy": "pluvieux",
      "d.and": " et ",
      "slot.bestAt": "Le mieux : {species}, {time}",
      "slot.rain": "{p}\xA0% \xB7 {mm} mm",
      "slot.rainDry": "{p}\xA0%",
      "p.jetty": "Ponton",
      "p.lake": "lac",
      "p.light": "Canne l\xE9g\xE8re (~30 m de lancer) : fond \xE0 environ {d} m",
      "p.heavy": "Jig lourd (~50 m de lancer) : fond \xE0 environ {d} m",
      "p.shallow": "Les premiers {m} m peu profonds ne sont pas relev\xE9s (moins de 5 m).",
      "p.loading": "Chargement des profondeurs\u2026",
      "p.none": "Pas de profil de profondeur pour ce coin.",
      "h.close": "Fermer",
      "h.why": "{label} \u2014 pourquoi ?",
      "h.model": "Mod\xE8le : {m} \xB7 Le score est une r\xE8gle empirique, pas une garantie de prise.",
      "h.windIs": "Le vent souffle {side}.",
      "h.lastModel": "(derni\xE8re valeur du mod\xE8le)",
      "f.numbers": "Valeurs horaires",
      "f.hideNumbers": "Masquer les valeurs",
      "f.colorNote": "Couleur : vert bon, jaune moyen, rouge mauvais. Vent et rafales en km/h, pluie en mm/h. Touchez une ligne \u2192 d\xE9tails de cette heure.",
      "f.models": "Quel mod\xE8le est utilis\xE9 ?",
      "f.hideModels": "Masquer les infos mod\xE8le",
      "f.hours": "{n} heures",
      "f.noData": "pas de donn\xE9es",
      "f.modelsNote": "Pour chaque heure, le mod\xE8le disponible le plus pr\xE9cis est utilis\xE9 : {list}.",
      "fi.goodHours": "Bonnes heures : {ranges}",
      "fi.noGood": "Pas d'heures clairement bonnes pour cette esp\xE8ce.",
      "fi.peak": "pic {time}",
      "fi.note": "Touchez une barre color\xE9e \u2192 explication de cette heure. Le score est une r\xE8gle empirique. Vous avez {n} entr\xE9es.",
      "fi.learnOn": "Le score tient maintenant aussi compte de vos prises.",
      "fi.learnOff": "Apr\xE8s 20 entr\xE9es, le score commence \xE0 apprendre de vos prises.",
      "fi.mine": "D'apr\xE8s votre journal",
      "fi.insight": "{species} : la plupart de vos prises avec un vent de {wind} km/h et le {slot} ({n} entr\xE9es).",
      "fi.techniques": "Techniques pour {species}",
      "hb.early": "t\xF4t le matin",
      "hb.morning": "matin",
      "hb.noon": "milieu de journ\xE9e",
      "hb.afternoon": "apr\xE8s-midi",
      "hb.evening": "soir",
      "fx.safety": "S\xE9curit\xE9",
      "fx.gust": "Rafales",
      "fx.hours": "Heures autoris\xE9es",
      "fx.season": "Saison",
      "fx.wind": "Vent",
      "fx.onshore": "Vent vers la rive",
      "fx.offshore": "Vent de terre",
      "fx.cross": "Vent lat\xE9ral",
      "fx.side": "Orientation de la rive",
      "fx.waves": "Vagues",
      "fx.light": "Lumi\xE8re",
      "fx.pressure": "Pression",
      "fx.water": "Temp\xE9rature de l'eau",
      "fx.wtrend": "Tendance de l'eau",
      "fx.cloud": "Nuages",
      "fx.rain": "Pluie",
      "fx.depth": "Profondeur",
      "fx.personal": "Vos entr\xE9es",
      "fx.closed": "P\xE9riode de protection",
      "fd.closed": "Cette esp\xE8ce est actuellement prot\xE9g\xE9e sur ce lac \u2014 rel\xE2chez toute prise imm\xE9diatement.",
      "fd.protected": "Cette esp\xE8ce est prot\xE9g\xE9e toute l'ann\xE9e sur ce lac.",
      "fd.storm": "Orage pr\xE9vu \u2014 une canne en carbone attire la foudre, quittez la rive.",
      "fd.gustDanger": "Rafales {v} km/h \u2014 dangereux.",
      "fd.gustCare": "Rafales {v} km/h \u2014 lancer et contr\xF4le difficiles.",
      "fd.hours": "En dehors des heures de p\xEAche autoris\xE9es sur ce lac.",
      "fd.spawn": "P\xE9riode de frai possible \u2014 manipulez les poissons avec soin, pensez \xE0 les rel\xE2cher.",
      "fd.season.top": "Tr\xE8s bonne saison (alimentation d'automne).",
      "fd.season.good": "Bonne saison.",
      "fd.season.weak": "Saison faible \u2014 poissons profonds et apathiques.",
      "fd.season.mid": "Saison moyenne.",
      "fd.wind.none": "Pas de donn\xE9es de vent.",
      "fd.wind.calm": "Calme ({v} km/h) \u2014 lancer facile, contact net avec le fond.",
      "fd.wind.light": "Vent faible ({v} km/h) \u2014 bon.",
      "fd.wind.fresh": "Vent frais ({v} km/h) \u2014 le contact avec le fond se complique avec des leurres l\xE9gers.",
      "fd.wind.strong": "Vent tr\xE8s fort ({v} km/h) \u2014 difficile \xE0 contr\xF4ler.",
      "fd.onshore": "Le vent souffle du lac vers la rive : les poissons fourrage sont pouss\xE9s vers le bord.",
      "fd.onshoreStrong": "Fort vent vers la rive : vagues et embruns, prudence.",
      "fd.offshore": "Le vent souffle de la terre vers le lac : l'eau reste calme pr\xE8s de la rive.",
      "fd.cross": "Vent lat\xE9ral : l\xE9g\xE8re d\xE9rive, facile \xE0 contr\xF4ler.",
      "fd.side.unknown": "Orientation de la rive inconnue ou vent tr\xE8s faible.",
      "fd.waves": "Vagues estim\xE9es ~{cm} cm ({km} km d'eau libre au vent) \u2014 leurres l\xE9gers difficiles \xE0 contr\xF4ler.",
      "fd.light.twilight": "Aube ou cr\xE9puscule \u2014 le moment le plus actif.",
      "fd.light.nightZander": "Obscurit\xE9 \u2014 le sandre chasse maintenant.",
      "fd.light.night": "Obscurit\xE9 \u2014 cette esp\xE8ce chasse \xE0 vue, activit\xE9 faible.",
      "fd.light.bright": "Fort soleil de midi \u2014 le sandre se retire en profondeur.",
      "fd.light.soft": "Journ\xE9e couverte \u2014 lumi\xE8re douce.",
      "fd.press.falling": "Pression en baisse ({v} hPa / 3 h) \u2014 activit\xE9 avant le front.",
      "fd.press.rising": "Pression en forte hausse (+{v} hPa / 3 h) \u2014 calme apr\xE8s le front.",
      "fd.press.post": "+{v} hPa en 24 h \u2014 apr\xE8s un front.",
      "fd.press.steady": "Pression stable.",
      "fd.water.ok": "{v} \xB0C (mod\xE8le) \u2014 favorable.",
      "fd.water.out": "{v} \xB0C (mod\xE8le) \u2014 hors de la plage pr\xE9f\xE9r\xE9e de {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Pas de temp\xE9rature de l'eau disponible.",
      "fd.wtrend.cool": "L'eau se refroidit ({v} \xB0C/jour).",
      "fd.wtrend.warm": "L'eau se r\xE9chauffe (+{v} \xB0C/jour).",
      "fd.cloud": "Ciel couvert ({v}\xA0%).",
      "fd.rain.mod": "Pluie continue {v} mm/h \u2014 contr\xF4le du leurre et s\xE9jour au bord plus difficiles.",
      "fd.rain.shower": "Averses : air instable, rafales soudaines possibles.",
      "fd.rain.risk": "Probabilit\xE9 de pluie {v}\xA0%.",
      "fd.rain.heavy": "Forte pluie {v} mm/h \u2014 mauvais pour la p\xEAche du bord.",
      "fd.rain.light": "Pluie faible {v} mm/h \u2014 influence peu les touches.",
      "fd.depth.none": "Pas d'eau relev\xE9e de plus de 5 m \xE0 port\xE9e de lancer.",
      "fd.depth.pike": "~{v} m \xE0 port\xE9e de lancer \u2014 le brochet utilise aussi le tombant.",
      "fd.depth.drop": "~{v} m \xE0 port\xE9e de lancer \u2014 avantage du tombant.",
      "fd.personal.pos": "Vous avez souvent pris du poisson dans des conditions similaires.",
      "fd.personal.neg": "Vous avez peu d'entr\xE9es dans ces conditions.",
      "m.layerMap": "Carte",
      "m.layerAir": "Photo a\xE9rienne",
      "m.layerDepth": "Profondeur (couleur + isobathes 10 m)",
      "m.layerHill": "Relief du fond",
      "m.picked": "Point choisi",
      "m.checking": "v\xE9rification du canton\u2026",
      "m.namePh": "Nom du coin (p. ex. bout du ponton)",
      "m.save": "Enregistrer comme coin",
      "m.added": "Ajout\xE9 et s\xE9lectionn\xE9.",
      "m.spotN": "Coin {n}",
      "m.saved": "Coins enregistr\xE9s",
      "m.delete": "Supprimer",
      "m.about": "\xC0 propos des donn\xE9es de profondeur",
      "m.locating": "Recherche de la position\u2026",
      "m.noGeo": "La localisation n'est pas prise en charge.",
      "m.geoAcc": "Pr\xE9cision \xB1{m} m (la position reste sur l'appareil).",
      "m.geoErr": "Position indisponible : {e}",
      "m.main": "Ponton d'Au",
      "qc.button": "Prise",
      "qc.saved": "{species} enregistr\xE9 \u2014 ajoutez photo et taille plus tard sous Journal \u203A Historique.",
      "qc.failed": "Impossible d'enregistrer : {e}",
      "sp.Egli": "Perche",
      "sp.Zander": "Sandre",
      "sp.Hecht": "Brochet",
      "sp.Forelle": "Truite",
      "sp.Felchen": "Cor\xE9gone (f\xE9ra/pal\xE9e)",
      "sp.Seesaibling": "Omble chevalier",
      "sp.\xC4sche": "Ombre",
      "sp.Di\u011Fer": "Autre",
      "mo.journal": "Prises",
      "mo.notify": "Notifications",
      "mo.guide": "Valeurs",
      "mo.rules": "R\xE8gles",
      "mo.tackle": "Mat\xE9riel",
      "mo.reliability": "Fiabilit\xE9",
      "mo.sources": "Sources",
      "j.new": "Nouveau",
      "j.history": "Historique",
      "j.stats": "Statistiques",
      "j.count": "Nombre",
      "j.length": "Taille (cm)",
      "j.weight": "Poids (g)",
      "j.technique": "Technique (drop shot, jig\u2026)",
      "j.bait": "Leurre / couleur / poids",
      "j.note": "Note",
      "j.when": "Heure (vide = maintenant)",
      "j.photo": "Ajouter une photo",
      "j.save": "Enregistrer",
      "j.autoNote": "M\xE9t\xE9o, vent, pression et temp\xE9rature de l'eau de cette heure sont ajout\xE9s automatiquement. Tout reste uniquement sur cet appareil.",
      "j.all": "Tous",
      "j.total": "poissons au total",
      "j.days": "jours",
      "j.bySpecies": "Par esp\xE8ce",
      "j.byMonth": "Par mois",
      "j.biggest": "Plus gros poisson",
      "j.biggestLen": "le plus gros {cm} cm",
      "j.export": "Exporter (JSON)",
      "j.fish": "{n} poissons",
      "j.delete": "Supprimer",
      "j.confirm": "Oui, supprimer",
      "j.cancel": "Annuler",
      "j.saveFail": "Impossible d'enregistrer : {e}",
      "n.title": "Notifications",
      "n.homescreen": "Pour les notifications sur iPhone : Safari \u2192 Partager \u2192 Sur l'\xE9cran d'accueil, puis ouvrez l'app depuis l'\xE9cran d'accueil.",
      "n.unsupported": "Cet appareil ne prend pas en charge Web Push (iOS 16.4 ou plus requis).",
      "n.storm": "Alerte orage et rafales dangereuses (12 heures \xE0 l'avance)",
      "n.daily": "Chaque soir \xE0 19:00 \u2014 la meilleure heure de demain",
      "n.enable": "Activer les notifications",
      "n.test": "Envoyer un test",
      "n.disable": "D\xE9sactiver",
      "n.on": "Activ\xE9es \u2713",
      "n.off": "D\xE9sactiv\xE9es.",
      "n.testOk": "Notification de test envoy\xE9e \u2713",
      "n.testFail": "Le test a \xE9chou\xE9.",
      "n.note": "Les alertes sont calcul\xE9es pour le coin principal Au. L'alerte orage est une r\xE8gle de l'app, pas une alerte officielle.",
      "n.denied": "Autorisation de notification refus\xE9e (R\xE9glages iPhone \u2192 Notifications \u2192 Bisszyt).",
      "n.noDevice": "Cet appareil ou navigateur ne prend pas en charge les notifications.",
      "n.server": "\xC9chec de l'inscription sur le serveur (HTTP {s}).",
      "g.title": "Que signifient les valeurs ?",
      "g.wind": "Vent 0\u201315 km/h est bon (calme compris) : lancer facile, contact net avec le fond. 15\u201322 moyen, au-del\xE0 de 22 mauvais.",
      "g.gust": "Rafales sous 30 tranquilles, 30\u201340 prudence, au-del\xE0 de 40 mauvais, au-del\xE0 de 55 dangereux.",
      "g.dir": "Direction = d'o\xF9 vient le vent ; la fl\xE8che indique o\xF9 il souffle. Le vent vers la rive pousse les poissons fourrage vers le ponton.",
      "g.rain": "Pluie : moins de 0,5 mm par heure compte comme sec, plus de 2 mm est fort.",
      "g.press": "Pression : stable ou en lente baisse est bon ; une hausse de plus de 2 hPa en 3 heures (apr\xE8s un front) est mauvaise.",
      "g.ownRules": "Ces seuils sont des r\xE8gles empiriques de l'app, pas des valeurs officielles.",
      "g.water": "Temp\xE9rature de l'eau (pr\xE9f\xE9r\xE9e par esp\xE8ce)",
      "g.colors": "Couleurs du score",
      "g.colorsText": "70 et plus bon (80+ tr\xE8s bon) \xB7 55\u201369 moyen \xB7 moins de 55 faible \xB7 gris : nuit, hors heures autoris\xE9es ou orage",
      "g.pressRow": "stable / en baisse",
      "g.pressBad": "en forte hausse",
      "push.stormTitle": "Au : alerte orage",
      "push.storm": "{what}, vers {hour}:00.",
      "push.thunder": "Orage",
      "push.gust": "Rafales dangereuses {v} km/h",
      "push.dailyTitle": "Demain \xE0 Au",
      "push.daily": "Le mieux demain : vers {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Les notifications fonctionnent \u2713",
      "bite.tackleFor": "Montage : {species}",
      "bite.title": "Qu'est-ce qui mord ici ?",
      "bite.at": "pour {time}",
      "bite.rodYours": "Votre canne : {rod}",
      "bite.rodGeneric": "Canne conseill\xE9e : puissance {range} g",
      "bite.why": "Pourquoi ce montage ?",
      "bite.others": "Autres esp\xE8ces",
      "leg.open": "Autoris\xE9",
      "leg.closed": "P\xE9riode de protection ({from}\u2013{to})",
      "leg.protected": "Prot\xE9g\xE9 toute l'ann\xE9e",
      "leg.min": "min. {cm} cm",
      "leg.limit": "{n} par jour",
      "leg.noLimit": "pas de limite journali\xE8re",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Couleurs naturelles (vert, brun, argent)",
      "adv.c.bright": "Couleurs vives (chartreuse, orange, blanc)",
      "adv.c.dark": "Couleurs sombres ou UV (noir, violet, UV)",
      "adv.s.slow": "R\xE9cup\xE9ration tr\xE8s lente, longues pauses",
      "adv.s.normal": "Rythme normal, courtes pauses",
      "adv.s.fast": "R\xE9cup\xE9ration plus rapide et vive",
      "adv.l.steel": "Bas de ligne acier ou titane (au moins 7 kg) obligatoire",
      "adv.l.fluoroZ": "Bas de ligne fluorocarbone 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Bas de ligne fluorocarbone 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m de fond \xE0 port\xE9e de lancer : plus lourd pour atteindre le fond.",
      "adv.r.wind": "Vent {w} km/h : plus lourd contre la d\xE9rive du fil.",
      "adv.r.calm": "Calme : plus l\xE9ger, pr\xE9sentation plus naturelle.",
      "adv.r.dark": "Obscurit\xE9 : une silhouette sombre se voit mieux.",
      "adv.r.lowlight": "Peu de lumi\xE8re ou eau trouble : les couleurs vives ressortent.",
      "adv.r.clear": "Lumineux et clair : les couleurs naturelles effraient moins.",
      "q.leader": "Bas de ligne",
      "q.colour": "Couleur",
      "q.speed": "Animation",
      "q.weight": "Poids",
      "sg.title": "Poissons du lac",
      "sg.lake": "Lac",
      "sg.where": "O\xF9 ?",
      "sg.how": "Comment p\xEAcher",
      "sg.bait": "Leurres et montage",
      "sg.best": "Meilleure p\xE9riode",
      "sg.rules": "R\xE8gle du lac de Zurich",
      "sg.catch": "Captures des p\xEAcheurs 2024 : lac de Zurich {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Source : Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, rapport annuel 2024.",
      "sg.general": "Les conseils reposent sur l'exp\xE9rience g\xE9n\xE9rale de p\xEAche (r\xE8gles empiriques), sans garantie.",
      "sg.photo": "Photo : {author}, {licence}, Wikimedia Commons",
      "sg.open": "D\xE9tails",
      "sg.egli.where": "Rives rocheuses, pieux de ponton et bords d'herbiers pr\xE8s de la rive ; plus profond en hiver (10\u201330 m).",
      "sg.egli.how": "Petit jig, drop shot ou petite cuill\xE8re pr\xE8s du fond avec de petits sauts.",
      "sg.egli.bait": "Shad ou ver 5\u20137 cm ; 5\u201314 g ; bas de ligne fluorocarbone 0,20\u20130,25 mm.",
      "sg.egli.best": "Automne (septembre\u2013novembre), aube et cr\xE9puscule.",
      "sg.zander.where": "Tombants profonds et structures de fond, 10\u201325 m de jour ; moins profond au cr\xE9puscule et la nuit.",
      "sg.zander.how": "Jig lourd, animation en escalier sur le fond ; les touches viennent surtout \xE0 la descente.",
      "sg.zander.bait": "Shad 10\u201312 cm, t\xEAte plomb\xE9e 14\u201328 g ; bas de ligne fluorocarbone 0,28\u20130,30 mm.",
      "sg.zander.best": "Automne ; aube, cr\xE9puscule et journ\xE9es nuageuses et venteuses.",
      "sg.hecht.where": "Bords d'herbiers et de roseli\xE8res, pontons, transitions entre eau peu profonde et profonde.",
      "sg.hecht.how": "Cuill\xE8res tournantes, ondulantes, jerkbaits ou gros shads \xE0 vitesse variable.",
      "sg.hecht.bait": "Leurres 10\u201320 cm, 15\u201340 g ; bas de ligne acier ou titane obligatoire.",
      "sg.hecht.best": "Automne et d\xE9but d'hiver ; toute la journ\xE9e, surtout par temps couvert.",
      "sg.forelle.where": "Eau libre pr\xE8s des bancs de poissons fourrage, dans les couches fra\xEEches et profondes ; pr\xE8s de la surface au printemps.",
      "sg.forelle.how": "Longs lancers du bord avec cuill\xE8res ou poissons nageurs ; surtout prise \xE0 la tra\xEEne en bateau.",
      "sg.forelle.bait": "Cuill\xE8res 10\u201325 g, poissons nageurs fins ; bas de ligne fluorocarbone 0,25\u20130,30 mm.",
      "sg.forelle.best": "Printemps (hors p\xE9riode de protection) ; journ\xE9es fra\xEEches et nuageuses.",
      "sg.felchen.where": "Eau libre, 5\u201340 m selon la saison ; parfois en surface sur les insectes.",
      "sg.felchen.how": "Surtout p\xEAche verticale en bateau avec la \xAB Hegene \xBB (gambe \xE0 nymphes) ; difficile du bord.",
      "sg.felchen.bait": "Petites nymphes, fil fin 0,12\u20130,16 mm, scion sensible.",
      "sg.felchen.best": "Printemps et \xE9t\xE9 ; journ\xE9es calmes sans vent.",
      "sg.seesaibling.where": "Eau froide et profonde, g\xE9n\xE9ralement sous 20 m.",
      "sg.seesaibling.how": "P\xEAche verticale profonde ou tra\xEEne ; rarement du bord.",
      "sg.seesaibling.bait": "Petite cuill\xE8re, pilker ou nymphe ; mat\xE9riel fin.",
      "sg.seesaibling.best": "Fin d'hiver et printemps (hors p\xE9riode de protection).",
      "sg.aesche.where": "Eaux courantes, propres et froides ; rare dans le lac.",
      "sg.aesche.how": "Prot\xE9g\xE9 toute l'ann\xE9e dans le lac de Zurich \u2014 rel\xE2chez imm\xE9diatement et avec soin.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Ajouter aux favoris",
      "fav.remove": "Retirer des favoris",
      "fav.title": "Favoris",
      "fav.here": "Vous \xEAtes ici",
      "m.nearYou": "Coin enregistr\xE9 le plus proche : {name} ({d} m)",
      "m.follow": "Suivre ma position",
      "tab.guide": "Guide des poissons",
      "fi.tabHours": "Jour par jour",
      "leg.unknown": "Aucune r\xE8gle indiqu\xE9e pour ce lac",
      "leg.lakeNone": "Ce coin n'est pas sur un lac pris en charge.",
      "leg.noteLake": "R\xE8gles {lake} ({stand}). Les autres lacs ont des r\xE8gles diff\xE9rentes.",
      "leg.limitNA": "limite journali\xE8re non indiqu\xE9e dans le document",
      "sp.Tr\xFCsche": "Lotte",
      "sp.Rotauge": "Gardon",
      "sp.Rotfeder": "Rotengle",
      "sp.Brachsmen": "Br\xE8me",
      "sp.Schleie": "Tanche",
      "sp.Karpfen": "Carpe",
      "sp.Alet": "Chevaine",
      "sp.Hasel": "Vandoise",
      "sp.Laube": "Ablette",
      "sp.Kaulbarsch": "Gr\xE9mille",
      "sp.Wels": "Silure",
      "sp.Barbe": "Barbeau",
      "sp.Sonnenbarsch": "Perche soleil",
      "sg.truesche.where": "Fond profond et froid ; plus pr\xE8s de la rive en hiver.",
      "sg.truesche.how": "P\xEAche au fond la nuit avec ver ou lani\xE8re de poisson.",
      "sg.truesche.best": "Hiver (d\xE9cembre\u2013f\xE9vrier), la nuit.",
      "sg.rotauge.where": "Bancs pr\xE8s de la rive, le long des herbiers et des pontons.",
      "sg.rotauge.how": "Flotteur avec petit hame\xE7on, asticot, pain ou ma\xEFs.",
      "sg.rotauge.best": "Printemps et automne, toute la journ\xE9e.",
      "sg.rotfeder.where": "Zones de rive peu profondes, herbeuses et ensoleill\xE9es, pr\xE8s de la surface.",
      "sg.rotfeder.how": "Flotteur l\xE9ger, pain ou asticot en surface.",
      "sg.rotfeder.best": "\xC9t\xE9, journ\xE9es chaudes et calmes.",
      "sg.brachsmen.where": "Plateaux plus profonds \xE0 fond meuble.",
      "sg.brachsmen.how": "Feeder ou p\xEAche au fond avec amorce ; ver, asticot, ma\xEFs.",
      "sg.brachsmen.best": "Fin d'\xE9t\xE9 et automne, soir et nuit.",
      "sg.schleie.where": "Roseaux et herbiers, zones peu profondes et vaseuses.",
      "sg.schleie.how": "Flotteur r\xE9gl\xE9 juste au-dessus du fond ; ver ou ma\xEFs.",
      "sg.schleie.best": "D\xE9but d'\xE9t\xE9, tr\xE8s t\xF4t le matin.",
      "sg.karpfen.where": "Baies peu profondes qui se r\xE9chauffent et bords d'herbiers.",
      "sg.karpfen.how": "P\xEAche au fond (hair rig), ma\xEFs ou bouillette ; patience.",
      "sg.karpfen.best": "Mai\u2013septembre, nuits chaudes.",
      "sg.alet.where": "Structures de rive, pontons et embouchures de ruisseaux.",
      "sg.alet.how": "Flotteur avec du pain ou petite cuill\xE8re tournante.",
      "sg.alet.best": "Du printemps \xE0 l'automne.",
      "sg.hasel.where": "Pr\xE8s de la rive dans l'eau courante ou agit\xE9e.",
      "sg.hasel.how": "Flotteur fin, asticot.",
      "sg.hasel.best": "Printemps et automne.",
      "sg.laube.where": "Grands bancs en surface, autour des pontons.",
      "sg.laube.how": "Flotteur tr\xE8s l\xE9ger, minuscule hame\xE7on, asticot ; aussi p\xEAch\xE9e comme vif.",
      "sg.laube.best": "\xC9t\xE9, toute la journ\xE9e.",
      "sg.kaulbarsch.where": "Fond, pierres et pieux de ponton ; avec la perche.",
      "sg.kaulbarsch.how": "Petit drop shot ou ver sous flotteur.",
      "sg.kaulbarsch.best": "Toute l'ann\xE9e, surtout en automne.",
      "sg.wels.where": "Fosses profondes, ports et autour des structures.",
      "sg.wels.how": "Mat\xE9riel lourd ; poisson mort ou grosse esche de fond ; fil solide.",
      "sg.wels.best": "Nuits d'\xE9t\xE9.",
      "sg.barbe.where": "Courant sur gravier ; surtout aux embouchures (Obersee).",
      "sg.barbe.how": "P\xEAche au fond ; ver ou fromage.",
      "sg.barbe.best": "\xC9t\xE9, le soir.",
      "sg.sonnenbarsch.where": "Rive peu profonde, chaude et herbeuse.",
      "sg.sonnenbarsch.how": "Petit flotteur et ver.",
      "sg.sonnenbarsch.best": "\xC9t\xE9.",
      "sg.present": "Esp\xE8ces recens\xE9es dans ce lac",
      "sg.minor": "Autres esp\xE8ces recens\xE9es de peu d'int\xE9r\xEAt pour les p\xEAcheurs : {list}",
      "sg.noRule": "Pas de r\xE8gle sp\xE9cifique pour cette esp\xE8ce dans cette source",
      "sg.rigs": "Montages adapt\xE9s",
      "sg.fish": "Poissons",
      "sg.tackle": "Montages",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Shad souple sur t\xEAte plomb\xE9e, anim\xE9 par sauts sur le fond.",
      "rig.jig.use": "5\u201328 g ; petit shad pour la perche, grand pour sandre/brochet.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Plomb tout au bout, hame\xE7on 20\u201360 cm plus haut ; le leurre tremble juste au-dessus du fond.",
      "rig.dropshot.use": "Plomb 7\u201320 g, leurre souple 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Plomb coulissant, perle et \xE9merillon ; un long bas de ligne laisse le leurre libre.",
      "rig.carolina.use": "10\u201325 g, bas de ligne 60\u2013100 cm ; bon par vent frais.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Plomb balle juste devant le leurre, pointe cach\xE9e dans le leurre ; anti-herbe.",
      "rig.texas.use": "7\u201314 g ; entre pierres et herbiers.",
      "rig.spinner.name": "Cuill\xE8re tournante / ondulante",
      "rig.spinner.what": "Leurre m\xE9tallique tournant ou ondulant ; attire par vibrations et reflets.",
      "rig.spinner.use": "5\u201330 g ; r\xE9cup\xE9ration r\xE9guli\xE8re ou avec pauses.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Imitation de poisson dure, flottante ou coulante ; la bavette r\xE8gle la profondeur.",
      "rig.wobbler.use": "7\u201315 cm ; bas de ligne acier pour le brochet.",
      "rig.pose.name": "Flotteur",
      "rig.pose.what": "Le flotteur tient l'esche \xE0 la profondeur voulue et signale la touche.",
      "rig.pose.use": "Fil fin, petit hame\xE7on ; asticot, ver, pain, ma\xEFs.",
      "rig.grund.name": "Fond / feeder",
      "rig.grund.what": "Un plomb ou un feeder repose sur le fond et l'esche attend l\xE0.",
      "rig.grund.use": "Br\xE8me, carpe, lotte, barbeau ; avec amorce.",
      "rig.hegene.name": "Hegene (gambe \xE0 nymphes)",
      "rig.hegene.what": "Plusieurs petites nymphes sur une ligne, anim\xE9es lentement \xE0 la verticale.",
      "rig.hegene.use": "Cor\xE9gone et omble ; surtout en bateau.",
      "rig.koederfisch.name": "Poisson mort",
      "rig.koederfisch.what": "Poisson mort sur flotteur ou au fond ; pour les carnassiers.",
      "rig.koederfisch.use": "Brochet, sandre, silure ; bas de ligne acier (brochet).",
      "tg.label": "Poisson cible",
      "tg.all": "Tous",
      "why.title": "Pourquoi ?",
      "why.best": "Meilleure heure pour {species} \xE0 {time} : ",
      "why.minus": "Contre : ",
      "pot.go": "Aller \xE0 ce coin",
      "pot.calc": "Calcul\u2026",
      "rng.wind": "bon 0\u201315",
      "rng.gust": "bon < 30",
      "rng.rain": "bon < 0,5 mm/h",
      "rng.water": "bon {lo}\u2013{hi} \xB0C",
      "jr.quick": "Saisie rapide",
      "jr.quickHint": "Touchez une esp\xE8ce \u2014 heure, lieu et m\xE9t\xE9o sont enregistr\xE9s automatiquement.",
      "jr.edit": "Modifier",
      "jr.save": "Enregistrer les modifications",
      "jr.added": "{species} enregistr\xE9.",
      "jr.details": "Ajouter des d\xE9tails",
      "jr.rod": "Canne",
      "jr.rodNone": "Non choisie",
      "jr.myRods": "Mon mat\xE9riel",
      "jr.rodAdd": "Ajouter du mat\xE9riel",
      "jr.rodName": "Nom (p. ex. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Facultatif : ajoutez votre mat\xE9riel pour voir quelle canne a pris quoi.",
      "jr.photoRemove": "Supprimer la photo",
      "jr.empty": "Pas encore d'entr\xE9es. Touchez une esp\xE8ce ci-dessus pour noter votre premier poisson.",
      "jr.byRod": "Par canne",
      "hl.ok": "Contr\xF4le des donn\xE9es : les {n} contr\xF4les sont r\xE9ussis",
      "hl.warn": "Contr\xF4le des donn\xE9es : {n} avertissement(s) \u2014 utilisez les valeurs concern\xE9es avec prudence",
      "hl.what": "\xC0 chaque arriv\xE9e de donn\xE9es, les valeurs sont contr\xF4l\xE9es (plages plausibles, actualit\xE9, coh\xE9rence pr\xE9vision\u2013mesure) ; les valeurs invalides sont \xE9cart\xE9es. Le serveur fait le m\xEAme contr\xF4le chaque heure.",
      "hl.device": "Contr\xF4les sur cet appareil",
      "hl.server": "Contr\xF4le du serveur",
      "hl.serverNA": "Pas encore de contr\xF4le du serveur disponible.",
      "hl.title": "Contr\xF4le des donn\xE9es",
      "fd.gustFeel": "Rafales {v} km/h \u2014 le fil fait un ventre, les touches se sentent mal.",
      "fd.waves.high": "Vagues estim\xE9es ~{cm} cm ({km} km d'eau libre) \u2014 difficile du bord avec du mat\xE9riel l\xE9ger.",
      "fd.onshoreNeutral": "Vent vers la rive ; l'avantage dispara\xEEt quand les vagues se forment.",
      "jr.blank": "Pas de poisson aujourd'hui",
      "jr.blankHours": "Combien d'heures ?",
      "jr.blankSaved": "Sortie bredouille enregistr\xE9e ({h} h).",
      "jr.blankWhy": "Notez aussi les jours bredouilles : l'app apprend quelles conditions n'ont pas march\xE9.",
      "jr.official": "Ce carnet reste sur cet appareil et ne remplace pas la statistique de p\xEAche officielle du canton. Si le canton exige une d\xE9claration des captures, faites-la en plus par la voie officielle.",
      "jr.officialApp": "App officielle du canton",
      "jr.noFish": "Pas de poisson",
      "jr.hours": "{h} h",
      "m.layerOsm": "Pontons et coins de p\xEAche (OSM)",
      "m.osmFishing": "Coin de p\xEAche (OSM)",
      "m.osmPier": "Ponton (OSM)",
      "m.outsideCH": "Ce point semble \xEAtre hors de Suisse.",
      "m.autoName": "Rive {lake}",
      "m.geoDenied": "Acc\xE8s \xE0 la position refus\xE9. iPhone : R\xE9glages \u203A Confidentialit\xE9 \u203A Service de localisation \u203A Safari \u203A \xAB Lorsque l'app est active \xBB.",
      "m.searchPh": "Chercher un lieu ou un lac (p. ex. Spiez, Thunersee)",
      "m.noResult": "Aucun r\xE9sultat.",
      "m.canton": "Canton {c}",
      "m.depthHere": "profondeur (swissBATHY3D)",
      "m.noDepthHere": "pas de relev\xE9 ici (terre ou moins de 5 m)",
      "m.onWater": "Ce point est sur le lac, \xE0 {m} m de la rive. En l'enregistrant, il est d\xE9plac\xE9 sur la rive la plus proche.",
      "m.addedSnapped": "Ajout\xE9 et s\xE9lectionn\xE9. Point d\xE9plac\xE9 sur la rive la plus proche ({m} m).",
      "m.noDepthShort": "pas de carte de profondeur",
      "m.resolving": "V\xE9rification des sources de donn\xE9es pour ce point\u2026",
      "m.notLake": "Ce point n'est pas \xE0 moins de 600 m d'un lac. La pr\xE9vision m\xE9t\xE9o fonctionne ; eau, profondeur et r\xE8gles ne sont pas disponibles ici (rivi\xE8res pas encore prises en charge).",
      "m.hintCH": "Touchez la carte, cherchez un lieu ou utilisez votre position. Vous pouvez enregistrer des coins partout en Suisse ; chaque coin indique quelles donn\xE9es sont disponibles.",
      "m.aboutCH": "Contours des lacs : OFEV/swisstopo VECTOR25. Profondeur : swisstopo swissBATHY3D (22 lacs relev\xE9s, seulement au-del\xE0 de ~5 m). Temp\xE9rature de l'eau : Eawag Alplakes (mod\xE8le 3D ou 1D). Niveau : OFEV. Vent mesur\xE9 : station M\xE9t\xE9oSuisse la plus proche.",
      "m.osmNote": "Les points orange sont des donn\xE9es communautaires OpenStreetMap (pontons, coins de p\xEAche). Acc\xE8s et autorisation de p\xEAche non v\xE9rifi\xE9s \u2014 v\xE9rifiez sur place.",
      "rg.lake": "Lac",
      "rg.max": "profondeur max. {m} m",
      "rg.noLake": "Pas de lac \xE0 proximit\xE9",
      "rg.forecast": "Pr\xE9vision m\xE9t\xE9o",
      "rg.forecastV": "M\xE9t\xE9oSuisse ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Vent mesur\xE9",
      "rg.windV": "Station {name} \xB7 {km} km",
      "rg.windNone": "Pas de station \xE0 moins de 30 km \u2014 pr\xE9vision seulement",
      "rg.water": "Temp\xE9rature de l'eau",
      "rg.water3d": "Mod\xE8le 3D Eawag (pour ce point)",
      "rg.water1d": "Mod\xE8le 1D Eawag (moyenne du lac)",
      "rg.waterNone": "Pas de mod\xE8le pour ce lac",
      "rg.level": "Niveau d'eau",
      "rg.levelV": "Mesure OFEV \xB7 {name}",
      "rg.levelNominal": "Non mesur\xE9 \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Carte de profondeur",
      "rg.depthYes": "swissBATHY3D disponible",
      "rg.depthNo": "Pas de profondeur relev\xE9e pour ce point",
      "rg.shore": "Orientation de la rive",
      "rg.shoreV": "face au lac \xE0 {deg}\xB0 (d'apr\xE8s le contour)",
      "rg.rules": "R\xE8gles de p\xEAche",
      "rg.rulesYes": "V\xE9rifi\xE9es \xE0 la source ({stand})",
      "rg.rulesNo": "Pas encore v\xE9rifi\xE9es dans l'app \u2014 suivez les r\xE8gles cantonales",
      "bs.title": "Meilleurs coins du bord sur ce lac",
      "bs.pier": "Ponton",
      "bs.shore": "Rive {lake}",
      "bs.shoreShort": "Rive",
      "bs.depth": "{d} m \xE0 port\xE9e de lancer",
      "bs.faces": "face au {dir}",
      "bs.none": "Aucun coin du bord adapt\xE9 n'a pu \xEAtre calcul\xE9 pour cette heure.",
      "bs.note": "Calcul\xE9 pour l'heure choisie : orientation de la rive et parcours du vent sur le lac (vagues) d'apr\xE8s le contour, profondeur swissBATHY3D si disponible, pr\xE9vision m\xE9t\xE9o. Les pontons proviennent d'OpenStreetMap. Acc\xE8s, terrains priv\xE9s, zones prot\xE9g\xE9es et autorisation de p\xEAcher depuis les pontons non v\xE9rifi\xE9s \u2014 v\xE9rifiez sur place.",
      "cp.0": "nord",
      "cp.1": "nord-est",
      "cp.2": "est",
      "cp.3": "sud-est",
      "cp.4": "sud",
      "cp.5": "sud-ouest",
      "cp.6": "ouest",
      "cp.7": "nord-ouest",
      "lr.conflict": "Sources contradictoires",
      "lr.closedNow": "Prot\xE9g\xE9 en ce moment",
      "lr.noMin": "pas de taille minimale",
      "lr.noClosed": "pas de p\xE9riode de protection",
      "lr.perDay": "{n} par jour",
      "lr.noLimit": "pas de limite journali\xE8re",
      "lr.source": "Source officielle",
      "lr.notes": "Notes de source (texte original)",
      "lr.notesHint": "Citations du texte officiel et notes de recherche ; en partie en allemand/anglais, non traduites.",
      "lr.hAny": "Pas de limite horaire dans la source",
      "lr.hWindow": "Autoris\xE9 {s1}\u2013{s2} \xE0 l'heure d'\xE9t\xE9 \xB7 {w1}\u2013{w2} \xE0 l'heure d'hiver",
      "lr.hSun": "De {b} min avant le lever \xE0 {a} min apr\xE8s le coucher du soleil",
      "lr.hSun0": "Du lever au coucher du soleil",
      "lr.hBan": "{f}\u2013{to} : interdit {a}\u2013{b}",
      "lr.hBanAll": "Toute l'ann\xE9e : interdit {a}\u2013{b}",
      "lr.hours": "Horaires",
      "lr.hoursNA": "Aucune r\xE8gle horaire trouv\xE9e pour ce lac dans la source.",
      "lr.hoursApp": "l'app marque ces heures comme \xAB non autoris\xE9 \xBB",
      "lr.free": "Rive sans permis",
      "lr.freeYes": "Libre (sous conditions)",
      "lr.freeNo": "Permis obligatoire",
      "lr.freeNA": "Non v\xE9rifi\xE9",
      "lr.patent": "Permis",
      "lr.buy": "Page de vente officielle",
      "lr.sanaYes": "Obligatoire",
      "lr.sanaNo": "Pas obligatoire",
      "lr.sanaNA": "Selon le permis / non v\xE9rifi\xE9",
      "lr.gear": "R\xE8gles sur le mat\xE9riel",
      "lr.open": "Points ouverts ({n})",
      "lr.sources": "Sources ({n})",
      "lr.disclaimer": "Valeurs tir\xE9es de textes officiels et affich\xE9es avec leur source (recherche du 04.11.2026). Le texte actuel du canton fait toujours foi ; les zones prot\xE9g\xE9es et interdites (cartes) ne sont pas incluses ici.",
      "lr.notInApp": "Les r\xE8gles pour {lake} ne sont pas encore v\xE9rifi\xE9es dans l'app. Lisez la page p\xEAche du canton avant de p\xEAcher.",
      "lr.noLakeHere": "Le coin choisi n'est pas sur un lac.",
      "lr.federal": "Base f\xE9d\xE9rale (toute la Suisse)",
      "lr.federalText": "OLFP : l'anguille (Aal) et le nase (Nase) ne peuvent pas \xEAtre captur\xE9s. Attestation de comp\xE9tence SaNa obligatoire pour les permis annuels. Vifs seulement l\xE0 o\xF9 le canton l'autorise ; hame\xE7ons \xE0 ardillon seulement pour les titulaires SaNa et seulement l\xE0 o\xF9 le canton l'autorise. Tailles minimales : truite 35 cm (grands lacs sous 800 m, ailleurs 22), omble 22, cor\xE9gone 25, ombre 28 cm \u2014 les cantons peuvent \xEAtre plus stricts.",
      "leg.lakeNoneCH": "Aucune r\xE8gle v\xE9rifi\xE9e dans l'app pour ce coin \u2014 suivez les r\xE8gles cantonales.",
      "sg.presentSrc": "Esp\xE8ces recens\xE9es dans ce lac ({n}) : Eawag {title}, {year}.",
      "sg.presentNA": "Liste des esp\xE8ces de ce lac non v\xE9rifi\xE9e. Sont affich\xE9es les esp\xE8ces cit\xE9es dans les r\xE8gles cantonales \u2014 cela ne veut pas dire qu'elles sont pr\xE9sentes dans le lac.",
      "sg.notCaught": "non captur\xE9 lors de l'inventaire",
      "sg.rulesFrom": "R\xE8gles : {lake} ({stand}). D\xE9tails et sources : {path}.",
      "w.title": "Sache quand \xE7a mord.",
      "w.lead": "\xC9valuation heure par heure pour votre rive en Suisse \u2014 donn\xE9es officielles, avec sources.",
      "w.b1": "Cr\xE9neaux : vent, rafales, vagues, pluie, lumi\xE8re et pression \xE9valu\xE9s ensemble",
      "w.b2": "Mesures : station M\xE9t\xE9oSuisse la plus proche, niveau OFEV, temp\xE9rature de l'eau Eawag",
      "w.b3": "Carte de profondeur (swissBATHY3D) et meilleurs coins du bord du lac",
      "w.b4": "R\xE8gles de source officielle pour 36 lacs ; ce qui n'est pas v\xE9rifi\xE9 est clairement signal\xE9",
      "w.gps": "Utiliser ma position",
      "w.map": "Choisir sur la carte ou par nom",
      "w.skip": "Continuer avec le coin d'exemple (Au, lac de Zurich)",
      "w.noLakeNear": "Pas de lac \xE0 moins de 600 m. Choisissez une rive sur la carte.",
      "w.honest": "Le score de touche est une estimation, pas une garantie. Les r\xE8gles actuelles du canton font toujours foi.",
      "d.noteNoLake": "Ce point n'est pas sur une rive de lac : seule la pr\xE9vision m\xE9t\xE9o s'applique.",
      "d.noteNoRules": "{lake} : r\xE8gles et liste des esp\xE8ces non v\xE9rifi\xE9es dans l'app. Le score utilise la m\xE9t\xE9o et l'orientation de la rive ; esp\xE8ces suppos\xE9es perche/brochet.",
      "d.noteNoSpecies": "{lake} : le texte officiel n'a pas de r\xE8gles par esp\xE8ce et la liste des esp\xE8ces n'est pas v\xE9rifi\xE9e. Score calcul\xE9 en supposant perche/brochet.",
      "d.noteSpecies": "La liste des esp\xE8ces de ce lac ne repose pas sur un inventaire (esp\xE8ces des r\xE8gles cantonales).",
      "d.dayOver": "Plus d'heures autoris\xE9es aujourd'hui",
      "d.dayClosed": "Aucune heure autoris\xE9e ce jour-l\xE0",
      "dayT.window": "Un court bon cr\xE9neau",
      "rng.rainMax": "max {max} mm/h",
      "lr.oldText": "Remarque : le texte officiel le plus r\xE9cent trouv\xE9 date de {stand} (avant 2024). Une version plus r\xE9cente peut exister \u2014 v\xE9rifiez aupr\xE8s du canton.",
      "set.theme": "Th\xE8me de couleurs",
      "th.alpine": "Matin alpin",
      "th.lagoon": "Lagon",
      "th.sunset": "Coucher de soleil",
      "th.glacier": "Glacier",
      "th.classic": "Classique",
      "set.title": "R\xE9glages",
      "nav.go": "Itin\xE9raire",
      "tr.title": "Pression et vent \xB7 3 jours",
      "tr.hint": "Touchez ou glissez sur le graphique pour lire les valeurs.",
      "set.lang": "Langue",
      "rules.protected": "Prot\xE9g\xE9",
      "t.length": "Longueur",
      "t.cast": "Puissance",
      "t.suits": "Adapt\xE9e pour : {list}",
      "t.note": "Ne d\xE9passez pas la puissance maximale ; utilisez toujours un bas de ligne acier pour le brochet.",
      "v.title": "Contr\xF4le des pr\xE9visions (par rapport \xE0 la mesure de W\xE4denswil)",
      "v.loading": "Chargement\u2026",
      "v.err": "Donn\xE9es de contr\xF4le indisponibles : {e}",
      "v.empty": "Pas encore assez de donn\xE9es ({s} pr\xE9visions, {o} mesures). Les donn\xE9es sont collect\xE9es chaque heure.",
      "v.model": "Mod\xE8le",
      "v.lead": "\xC9ch\xE9ance",
      "v.mae": "Erreur moyenne",
      "v.bias": "Biais",
      "v.dir": "Erreur de direction",
      "v.note": "Erreur = pr\xE9vision \u2212 mesure (km/h). L'erreur de direction est circulaire ; heures sous 3,6 km/h exclues. La station terrestre ne repr\xE9sente pas exactement le port.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Sources des donn\xE9es",
      "s.labels": "Chaque valeur est \xE9tiquet\xE9e avec son origine : Mesur\xE9 \xB7 Pr\xE9vision \xB7 Mod\xE8le \xB7 Calcul\xE9 \xB7 R\xE8gle empirique \xB7 Historique \xB7 Pas de donn\xE9es. Les donn\xE9es manquantes ne sont jamais invent\xE9es.",
      "s.version": "Version {v} \xB7 build {d}",
      "moon.0": "Nouvelle lune",
      "moon.1": "Premier croissant",
      "moon.2": "Premier quartier",
      "moon.3": "Gibbeuse croissante",
      "moon.4": "Pleine lune",
      "moon.5": "Gibbeuse d\xE9croissante",
      "moon.6": "Dernier quartier",
      "moon.7": "Dernier croissant",
      "rod.bigl": "Carbone Toray 40T \xB7 moulinet 2000, frein 6 kg, 5+1 roulements \xB7 tresse 8 brins 0,14 mm",
      "rod.wxm": "Carbone 30T + 24T, action moderate fast \xB7 10 anneaux Seaguide \xB7 moulinet 4000, frein 9 kg, 5,2:1",
      "rod.biglFor": "Jig \xE0 perche, drop shot, Carolina, Texas, jig l\xE9ger \xE0 sandre",
      "rod.wxmFor": "Jigs lourds, sandre, leurres \xE0 brochet (avec bas de ligne acier)",
      "ta.title": "Cible : {species}",
      "ta.compare": "Quel poisson viser aujourd'hui ?",
      "ta.compareNote": "Touchez \u2192 analyse d\xE9taill\xE9e pour ce poisson. Le score est une r\xE8gle empirique.",
      "ta.noWindow": "pas de cr\xE9neau clairement bon",
      "ta.verdict": "\xC9valuation",
      "ta.peak": "le mieux \xE0 {time} ({s})",
      "ta.when": "Bonnes heures",
      "ta.depth": "Profondeur",
      "ta.depthV": "\xE0 cette saison g\xE9n\xE9ralement {a}\u2013{b} m de jour, {c}\u2013{d} m \xE0 l'aube/au cr\xE9puscule",
      "ta.reachOk": "~{d} m atteignables ici \xE0 port\xE9e de lancer",
      "ta.reachNo": "seulement ~{d} m \xE0 port\xE9e de lancer ici \u2014 choisissez une rive/un ponton plus profond",
      "ta.reachNA": "profondeur de ce point non relev\xE9e",
      "ta.waterIn": "dans la plage pr\xE9f\xE9r\xE9e ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "sous la plage pr\xE9f\xE9r\xE9e ({lo}\u2013{hi} \xB0C) \u2014 animez lentement",
      "ta.waterWarm": "au-dessus de la plage pr\xE9f\xE9r\xE9e ({lo}\u2013{hi} \xB0C) \u2014 p\xEAchez plus profond",
      "ta.legal": "R\xE8gle",
      "ta.note": "Les plages de profondeur et de temp\xE9rature sont l'exp\xE9rience g\xE9n\xE9rale de p\xEAche (r\xE8gle empirique), non mesur\xE9es pour ce lac.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "Shad 5\u20137 cm, t\xEAte plomb\xE9e 5\u201312 g, hame\xE7on #2\u20131/0",
      "techR.e-jig": "Laisser toucher le fond, 1\u20132 petits sauts, retour au fond ; la plupart des touches viennent \xE0 la descente.",
      "techW.e-jig": "La m\xE9thode toute saison ; pierres, cassures et tombants.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Plomb 7\u201314 g en bas, hame\xE7on #4\u2013#1 20\u201350 cm au-dessus, leurre fin 5\u20138 cm",
      "techR.e-dropshot": "Plomb au fond ; faire vibrer le leurre sur place, tirer de quelques cm, longues pauses.",
      "techW.e-dropshot": "Eau froide et postes profonds et calmes ; l'une des meilleures pour la perche en hiver.",
      "tech.e-carolina": "Montage Carolina",
      "techS.e-carolina": "Plomb coulissant 10\u201320 g + perle + \xE9merillon, bas de ligne fluorocarbone 60\u2013100 cm, leurre 5\u20137 cm",
      "techR.e-carolina": "Tra\xEEner lentement sur le fond avec des pauses ; le leurre flotte derri\xE8re le plomb.",
      "techW.e-carolina": "Par vent et pour prospecter de grands fonds plats.",
      "tech.e-texas": "Montage Texas",
      "techS.e-texas": "Plomb balle 7\u201314 g, hame\xE7on texan cach\xE9 dans le leurre (anti-herbe)",
      "techR.e-texas": "Petits sauts entre pierres et herbiers, par-dessus les obstacles.",
      "techW.e-texas": "\xC9t\xE9 et automne, hauts-fonds herbeux et pierreux.",
      "tech.e-spinner": "Cuiller tournante / petite ondulante",
      "techS.e-spinner": "Cuiller taille 1\u20133 ou ondulante 5\u201312 g",
      "techR.e-spinner": "R\xE9cup\xE9ration r\xE9guli\xE8re avec changements de vitesse ; la palette doit tourner.",
      "techW.e-spinner": "Perche active en eau chaude ; bord peu profond, matin et soir.",
      "tech.e-crank": "Petit poisson nageur (crank)",
      "techS.e-crank": "Poisson nageur 4\u20137 cm, plong\xE9e faible ou moyenne",
      "techR.e-crank": "R\xE9cup\xE9ration r\xE9guli\xE8re, toucher les pierres, courtes pauses.",
      "techW.e-crank": "Eau chaude, hauts-fonds et bordures.",
      "tech.e-pose": "Flotteur + ver",
      "techS.e-pose": "Flotteur fin (poids de lancer 7\u201312 g), hame\xE7on #8\u2013#12, ver ou asticots juste au-dessus du fond",
      "techR.e-pose": "Laisser l'app\xE2t immobile ; quand le flotteur plonge, attendre quelques secondes, puis ferrer.",
      "techW.e-pose": "App\xE2t naturel ; marche aussi en eau froide et par temps calme.",
      "tech.z-jig": "Jig (sandre)",
      "techS.z-jig": "Shad 10\u201312 cm, t\xEAte plomb\xE9e 14\u201328 g",
      "techR.z-jig": "Pas \xE0 pas au contact du fond : 2 tours de moulinet, laisser couler ; les touches viennent \xE0 la descente.",
      "techW.z-jig": "Tombants profonds, soir et nuit ; meilleure p\xE9riode en automne.",
      "tech.z-dropshot": "Drop shot (sandre)",
      "techS.z-dropshot": "Plomb 10\u201320 g, hame\xE7on #1\u20132/0, leurre fin 7\u201310 cm, bas de ligne 30\u201360 cm",
      "techR.z-dropshot": "Animer tr\xE8s lentement sur place, longues pauses.",
      "techW.z-dropshot": "Eau froide, sandres post\xE9s profond en journ\xE9e.",
      "tech.z-wobbler": "Poisson nageur fin (nuit)",
      "techS.z-wobbler": "Poisson nageur fin 9\u201313 cm \xE0 faible plong\xE9e",
      "techR.z-wobbler": "R\xE9cup\xE9ration tr\xE8s lente et r\xE9guli\xE8re le long du bord peu profond.",
      "techW.z-wobbler": "La nuit et au cr\xE9puscule le sandre monte dans le peu profond ; saison chaude.",
      "tech.z-deadbait": "Poisson mort (fond)",
      "techS.z-deadbait": "Poisson mort, plomb coulissant 15\u201330 g, bas de ligne fluorocarbone, hame\xE7on #1\u20132/0",
      "techR.z-deadbait": "Laisser au fond, fil d\xE9tendu ; \xE0 la touche, laisser quelques secondes.",
      "techW.z-deadbait": "Soir et nuit, eau froide ; r\xE8gles sur les poissons d'app\xE2t selon le lac.",
      "tech.h-shad": "Gros shad (brochet)",
      "techS.h-shad": "Shad 10\u201318 cm, t\xEAte plomb\xE9e 15\u201330 g, bas de ligne acier",
      "techR.h-shad": "Au contact du fond ou en ondulant mi-eau, avec des pauses.",
      "techW.h-shad": "Automne et hiver, tombants plus profonds.",
      "tech.h-spinner": "Cuiller / ondulante (brochet)",
      "techS.h-spinner": "Grosse cuiller taille 4\u20135 ou ondulante 15\u201330 g, bas de ligne acier",
      "techR.h-spinner": "R\xE9gulier le long de la bordure d'herbiers, avec quelques \xE0-coups.",
      "techW.h-spinner": "Saison chaude, bord peu profond et herbeux.",
      "tech.h-jerk": "Jerkbait / poisson nageur",
      "techS.h-jerk": "Jerkbait ou poisson nageur 10\u201315 cm, bas de ligne acier",
      "techR.h-jerk": "Tir\xE9es rythm\xE9es et pauses ; la plupart des touches viennent \xE0 l'arr\xEAt.",
      "techW.h-jerk": "Fin du printemps et automne, bordures peu profondes.",
      "tech.h-deadbait": "Poisson mort (flotteur)",
      "techS.h-deadbait": "Poisson mort sous flotteur, bas de ligne acier, monture \xE0 triples",
      "techR.h-deadbait": "Laisser au bord des herbiers ; quand le flotteur part, attendre un peu, puis ferrer.",
      "techW.h-deadbait": "Eau froide et hiver ; r\xE8gles sur les poissons d'app\xE2t selon le lac.",
      "tk.r.tooShallow": "Seulement ~{d} m \xE0 port\xE9e de lancer : cette m\xE9thode demande au moins {need} m.",
      "tk.r.deepShallowLure": "~{d} m de fond : ce leurre peu plongeant ne marche qu'en bordure.",
      "tk.r.deepGood": "~{d} m de profondeur \xE0 port\xE9e : bien pour une m\xE9thode au fond.",
      "tk.r.coldSlow": "Eau {t} \xB0C : poissons lents, pr\xE9sentation lente avantag\xE9e.",
      "tk.r.coldFast": "Eau {t} \xB0C : les leurres rapides sont faibles en eau froide.",
      "tk.r.coolSlow": "Eau {t} \xB0C : pr\xE9sentation lente un peu meilleure.",
      "tk.r.coolFast": "Eau {t} \xB0C : un peu froid pour les leurres rapides.",
      "tk.r.warmFast": "Eau {t} \xB0C : poissons actifs, les leurres rapides marchent.",
      "tk.r.warmSlow": "Eau {t} \xB0C : pr\xE9sentation tr\xE8s lente moins n\xE9cessaire en eau chaude.",
      "tk.r.noTemp": "Temp\xE9rature de l'eau inconnue : non \xE9valu\xE9e.",
      "tk.r.windHard": "Vent {w} km/h : contr\xF4le du fil difficile avec cette m\xE9thode.",
      "tk.r.windGood": "Vent {w} km/h : une m\xE9thode lourde au fond supporte bien le vent.",
      "tk.r.calmFinesse": "Calme : id\xE9al pour une pr\xE9sentation fine.",
      "tk.r.nightMethod": "Nuit : c'est une m\xE9thode de nuit.",
      "tk.r.nightOnly": "Jour : cette m\xE9thode est efficace dans l'obscurit\xE9.",
      "tk.r.lightBad": "Faible avec cette lumi\xE8re : les leurres visuels servent peu la nuit.",
      "tk.r.lowLight": "Peu de lumi\xE8re : bon moment pour les leurres anim\xE9s.",
      "tk.r.season": "M\xE9thode reconnue en cette saison.",
      "tk.r.baitRule": "Poisson d'app\xE2t : le vif est interdit sur de nombreux lacs et le mort est aussi r\xE9glement\xE9 ; v\xE9rifiez les r\xE8gles du lac.",
      "tk.alts": "Autres m\xE9thodes adapt\xE9es",
      "bd.all": "Afficher les {n} succ\xE8s",
      "cm.todayOne": "1 prise aujourd\u2019hui",
      "cm.foryou": "Pour toi",
      "cm.todayT": "O\xF9 \xE7a mord ?",
      "cm.todayN": "{n} prises aujourd\u2019hui",
      "cm.question": "Question",
      "cm.answer": "R\xE9pondre",
      "cm.reply": "R\xE9pondre",
      "cm.replyingTo": "R\xE9ponse \xE0 {name}",
      "cm.kindCatch": "Prise",
      "cm.kindQ": "Question \xE0 tous",
      "cm.qLabel": "Ta question",
      "cm.qPh": "p. ex. Qu\u2019est-ce qui marche pour la perche au {lake} en ce moment ?",
      "cm.qSend": "Poser la question",
      "cm.qShort": "Pr\xE9cise un peu ta question (8 caract\xE8res min.).",
      "cm.act.reply": "{name} t\u2019a r\xE9pondu :",
      "cm.act.mention": "{name} t\u2019a mentionn\xE9 :",
      "cm.act.post": "{name} a partag\xE9 une prise",
      "n.social": "Communaut\xE9 : Petri Heil, commentaires, abonn\xE9s (max. 2 par jour)",
      "push.s.title": "Communaut\xE9 Bisszyt",
      "push.s.likes": "{n}\xD7 Petri Heil pour ta prise",
      "push.s.comments": "{n} nouveaux commentaires",
      "push.s.follows": "{n} nouveaux abonn\xE9s",
      "push.s.post1": "{name} a partag\xE9 une prise",
      "push.s.posts": "{n} nouvelles prises de tes abonnements",
      "bd.title": "Succ\xE8s ({n}/{all})",
      "bd.records": "Tes records",
      "bd.patterns": "Tes tendances",
      "bd.first": "Premi\xE8re prise",
      "bd.first.d": "Petri Heil \u2013 le d\xE9but !",
      "bd.fish10": "10 poissons",
      "bd.fish10.d": "\xC0 deux chiffres.",
      "bd.fish50": "50 poissons",
      "bd.fish50.d": "P\xEAcheur du bord aguerri.",
      "bd.species3": "3 esp\xE8ces",
      "bd.species3.d": "Polyvalent.",
      "bd.species5": "5 esp\xE8ces",
      "bd.species5.d": "Collectionneur d\u2019esp\xE8ces.",
      "bd.days10": "10 jours de p\xEAche",
      "bd.days10.d": "La pers\xE9v\xE9rance paie.",
      "bd.days30": "30 jours de p\xEAche",
      "bd.days30.d": "Le lac te conna\xEEt.",
      "bd.early": "L\xE8ve-t\xF4t",
      "bd.early.d": "Prise avant 7 h.",
      "bd.late": "P\xEAcheur du soir",
      "bd.late.d": "Prise apr\xE8s 20 h.",
      "bd.bigEgli": "Perche 30 cm+",
      "bd.bigEgli.d": "Un beau sp\xE9cimen !",
      "bd.bigHecht": "Brochet 70 cm+",
      "bd.bigHecht.d": "Respect !",
      "bd.bigZander": "Sandre 60 cm+",
      "bd.bigZander.d": "Ma\xEEtre de l\u2019\u0153il de verre.",
      "bd.honest": "Carnet honn\xEAte",
      "bd.honest.d": "5 jours sans prise not\xE9s \u2013 c\u2019est ce qui apprend le plus \xE0 l\u2019app.",
      "bd.photos": "Photographe",
      "bd.photos.d": "5 prises avec photo.",
      "bite.more": "Plus : pourquoi, alternatives, r\xE8gles",
      "cm.postGone": "Cette publication n'est plus disponible.",
      "cm.blocked": "Bloqu\xE9 \u2013 tu ne verras plus cette personne.",
      "cm.activity": "Activit\xE9",
      "cm.following": "Abonnements",
      "cm.allFish": "Tous les poissons",
      "cm.top": "Prises de la semaine",
      "cm.followEmpty": "Rien pour l\u2019instant. Touche un profil \u2192 \xAB Suivre \xBB pour voir ses prises ici.",
      "cm.rulesT": "R\xE8gles de la communaut\xE9",
      "cm.rule1": "Uniquement tes propres photos et de vraies prises.",
      "cm.rule2": "Respect : ni insultes, ni haine, ni harc\xE8lement \u2013 tol\xE9rance z\xE9ro.",
      "cm.rule3": "Respecte les p\xE9riodes de protection, tailles minimales et la loi \u2013 aucune publication montrant une infraction.",
      "cm.rule4": "Pas de pub, pas de spam, pas de donn\xE9es priv\xE9es d\u2019autrui.",
      "cm.rule5": "Signale via \xAB \xB7\xB7\xB7 \xBB : nous examinons les signalements sous 24 heures et supprimons contenus et comptes contraires aux r\xE8gles. Tu peux bloquer n\u2019importe qui.",
      "cm.rulesOk": "J'accepte",
      "cm.water": "Eau",
      "cm.air": "Air",
      "cm.wind": "Vent",
      "cm.linkCopied": "Lien copi\xE9",
      "cm.share": "Partager",
      "cm.block": "Bloquer",
      "cm.unblock": "D\xE9bloquer",
      "cm.blockedInfo": "Tu as bloqu\xE9 cette personne.",
      "cm.offensive": "Pas d\u2019insultes s\u2019il te pla\xEEt \u2013 le texte n\u2019a pas \xE9t\xE9 envoy\xE9.",
      "cm.catches": "prises",
      "cm.followers": "abonn\xE9s",
      "cm.followingN": "abonnements",
      "cm.follow": "Suivre",
      "cm.unfollow": "Abonn\xE9 \u2713",
      "cm.noActivity": "Rien encore. Partage une prise \u2013 Petri Heil, commentaires et abonn\xE9s appara\xEEtront ici.",
      "cm.act.like": "{name} dit Petri Heil",
      "cm.act.comment": "{name} a comment\xE9 :",
      "cm.act.follow": "{name} te suit",
      "cm.method": "M\xE9thode",
      "cm.condAdd": "Afficher les conditions",
      "set.support": "Aide & contact",
      "set.supportB": "Questions, bugs ou un probl\xE8me dans la communaut\xE9 ? \xC9cris-nous.",
      "sp.Aal": "Anguille",
      "sp.Nase": "Hotu",
      "sp.Regenbogenforelle": "Truite arc-en-ciel",
      "am.title": "Ma p\xEAche",
      "am.intro": "Pour que chaque conseil te corresponde : avec ou sans permis, tes m\xE9thodes, tes poissons, tes cannes.",
      "am.open": "Adapter ma p\xEAche (permis, m\xE9thodes, cannes)",
      "am.permitT": "Permis",
      "am.permitQ": "Au {lake}, je p\xEAche :",
      "am.patent": "avec permis",
      "am.free": "sans permis",
      "am.unknown": "je ne sais pas",
      "am.withPatent": "avec permis",
      "am.withoutPatent": "sans permis (p\xEAche libre)",
      "am.onlyPatent": "Au {lake}, la p\xEAche n'est autoris\xE9e qu'avec un permis (pas de p\xEAche libre pour les adultes).",
      "am.freeUnclear": "Les textes officiels ne disent pas clairement si l'on peut p\xEAcher sans permis au {lake} (non v\xE9rifi\xE9). Nous comptons donc avec un permis.",
      "am.buy": "Acheter un permis pour le {lake}",
      "am.f.rods": "au maximum {n} canne",
      "am.f.barbless": "hame\xE7on simple sans ardillon",
      "am.f.float": "flotteur fixe obligatoire",
      "am.f.noLures": "pas de leurres artificiels (ni leurre souple, jig, cuill\xE8re, poisson nageur)",
      "am.f.luresUnverified": "leurres artificiels : non r\xE9gl\xE9s par le texte officiel (non v\xE9rifi\xE9) \u2013 nous ne les recommandons pas sans permis",
      "am.f.noBaitfish": "pas de poissons d'app\xE2t",
      "am.f.flies": "mouches autoris\xE9es",
      "am.f.card": "carte de p\xEAche libre gratuite n\xE9cessaire",
      "am.freeRulesHere": "Sans permis au {lake} :",
      "am.hidden": "Masqu\xE9es : {n}",
      "am.hiddenFree": "non autoris\xE9 ici sans permis",
      "am.hiddenUnverified": "non v\xE9rifi\xE9 sans permis",
      "am.noneFree": "Sans permis, il ne reste au {lake} aucune m\xE9thode s\xFBrement autoris\xE9e pour le {species}.",
      "am.noneMethod": "Avec les m\xE9thodes choisies, il n'y a pas de montage adapt\xE9 pour le {species}.",
      "am.tryEgli": "Astuce : la perche aux app\xE2ts naturels (ver sous un flotteur) se p\xEAche sans permis \u2013 choisis la perche comme poisson cible en haut.",
      "am.yourRod": "Convient \xE0 ta canne : {rod}",
      "am.methodsT": "Avec quoi p\xEAches-tu ?",
      "am.m.natural": "App\xE2ts naturels",
      "am.md.natural": "Ver, asticot, p\xE2te \u2013 sous un flotteur ou au fond",
      "am.m.soft": "Leurre souple & jig",
      "am.md.soft": "T\xEAte plomb\xE9e avec leurre souple",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Leurres durs",
      "am.md.hard": "Cuill\xE8re, poisson nageur, jerkbait",
      "am.m.deadbait": "Poisson d'app\xE2t",
      "am.md.deadbait": "poisson d'app\xE2t mort (o\xF9 autoris\xE9)",
      "am.targetsT": "Tes poissons au {lake}",
      "am.noScore": "Nous ne calculons pas encore d'heure de touche pour ce poisson ; les r\xE8gles s'appliquent quand m\xEAme.",
      "am.rodsT": "Mes cannes",
      "am.rodsB": "Avec le poids de lancer, Bisszyt te dit quelle canne prendre aujourd'hui.",
      "am.from": "de g",
      "am.to": "\xE0 g",
      "am.private": "Tout ici reste sur ton t\xE9l\xE9phone et n'est visible par personne.",
      "tech.e-grund": "Montage de fond + ver",
      "techS.e-grund": "Plomb coulissant 10\u201325 g, bas de ligne 50\u201380 cm, hame\xE7on simple n\xB0 8\u201310, ver ou asticots au fond",
      "techR.e-grund": "Attendre ligne l\xE9g\xE8rement tendue ; aux petites touches, donner un peu de fil, puis ferrer.",
      "techW.e-grund": "App\xE2t naturel au fond ; bien par vent et eau profonde devant la rive.",
      "gate.tomorrow": "demain",
      "w.start": "C'est parti",
      "w.step": "\xC9tape {n} sur 3",
      "w.free": "Sans compte ni carte \u2013 essaie, tout simplement.",
      "w.invited": "Invitation active (code {code}) : \xE0 ton premier paiement, tu re\xE7ois CHF 5 de cr\xE9dit pour du mat\xE9riel.",
      "w.spotT": "O\xF9 p\xEAches-tu ?",
      "w.spotB": "Nous cherchons la rive la plus proche et calculons tout de suite avec les donn\xE9es en direct.",
      "w.fishT": "Que p\xEAches-tu ?",
      "w.fishB": "Nous t'affichons d'abord les horaires et montages pour ce poisson. Tu peux changer \xE0 tout moment.",
      "w.fishAll": "Tout ce qui mord",
      "w.nameL": "Comment t'appeler ? (facultatif)",
      "w.namePh": "Pr\xE9nom",
      "w.go": "Voir mon heure de touche",
      "w.nameWhy": "Seulement ton pr\xE9nom, pour que Bisszyt te salue. Il reste sur ton t\xE9l\xE9phone.",
      "tour.hi": "Salut {name} !",
      "tour.1t": "Voici ton score de touche.",
      "tour.1b": "De 0 \xE0 100 : \xE0 quel point \xE7a mord aujourd'hui \xE0 ton poste. Vent, pression, lumi\xE8re, temp\xE9rature de l'eau et p\xE9riodes de protection sont d\xE9j\xE0 pris en compte.",
      "tour.2t": "Les meilleures heures",
      "tour.2b": "Vert signifie : vas-y. Touche un jour ou une heure pour voir pourquoi.",
      "tour.3t": "Ce qu'on met au bout de la canne",
      "tour.3b": "Le bon montage selon la temp\xE9rature de l'eau, le vent et le poisson \u2013 avec poids, profondeur et rythme. Fini les devinettes au bord de l'eau.",
      "tour.4t": "La profondeur devant toi",
      "tour.4b": "Le profil de profondeur de la rive vers le lac : tu vois \xE0 quelle distance lancer pour atteindre le tombant.",
      "tour.5t": "Des prises de toute la Suisse",
      "tour.5b": "Dans la communaut\xE9, tu vois ce que les autres ont pris aujourd'hui \u2013 et tu montres ta propre prise.",
      "tour.6t": "Ne plus jamais rater le bon moment",
      "tour.6b": "Nous te pr\xE9venons la veille d'une bonne journ\xE9e et t'alertons en cas de temp\xEAte \u2013 avec ton pr\xE9nom, sans publicit\xE9.",
      "tour.home": "Astuce : dans Safari, touche Partager \u203A \xAB Sur l'\xE9cran d'accueil \xBB. Bisszyt d\xE9marre alors comme une app et peut te rappeler le meilleur moment.",
      "tour.next": "Suivant",
      "tour.skip": "Passer",
      "tour.done": "C'est parti",
      "tour.later": "Plus tard",
      "tour.notif": "Oui, pr\xE9viens-moi",
      "tour.notifFail": "Les notifications n'ont pas pu \xEAtre activ\xE9es. Tu les trouves dans les r\xE9glages.",
      "trial.inviteT": "{name}, essaie Bisszyt {n} jours gratuitement",
      "trial.inviteT0": "Essaie Bisszyt {n} jours gratuitement",
      "trial.used": "Tu as utilis\xE9 Bisszyt {n} jours.",
      "trial.catches": "Dans ton carnet : {n}.",
      "trial.inviteB": "Aujourd'hui CHF 0. Ensuite d\xE8s {y} par mois (abonnement annuel). Nous te le rappelons 2 jours avant la fin ; r\xE9siliable en un geste.",
      "trial.preview": "Encore {n} jours o\xF9 tout est ouvert \u2013 m\xEAme sans essai.",
      "trial.preview1": "Aujourd'hui, tout est encore ouvert sans essai.",
      "trial.inviteBtn": "Voir l'essai gratuit de {n} jours",
      "gate.kickerName": "Gr\xFCezi {name} ! Aujourd'hui \xE0 ton poste :",
      "gate.keep": "Avec l'essai gratuit, tout continue sans interruption.",
      "pro.terms": "L'essai dure {n} jours ; si tu r\xE9silies avant, tu ne paies rien. L'abonnement se renouvelle automatiquement et se r\xE9silie \xE0 tout moment : dans Bisszyt sous R\xE9glages \u203A Bisszyt Pro \u203A G\xE9rer l'abonnement (en cas d'achat dans l'App Store ou sur Google Play, l\xE0-bas).",
      "push.stormTitleS": "{spot} : alerte temp\xEAte",
      "push.stormN": "{name}, attention : {what} vers {hour}h00.",
      "push.dailyTitleS": "Demain : {spot}",
      "push.dailyN": "{name}, demain le mieux vers {hour}h00 : {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, les notifications fonctionnent \u2713",
      "mail.subject": "Ton lien de connexion Bisszyt",
      "mail.body": "Touche le bouton pour te connecter \xE0 Bisszyt. Le lien est valable 15 minutes et une seule fois.",
      "mail.button": "Se connecter \xE0 Bisszyt",
      "mail.ignore": "Tu n'as rien demand\xE9 ? Ignore simplement cet e-mail.",
      "cm.emailLabel": "E-mail",
      "cm.emailSend": "Envoyer le lien",
      "cm.emailSent": "Lien envoy\xE9. Ouvre l'e-mail sur cet appareil et touche le bouton.",
      "cm.emailFail": "L'envoi a \xE9chou\xE9. R\xE9essaie plus tard.",
      "cm.emailMany": "Trop de tentatives. R\xE9essaie dans 15 minutes.",
      "cm.or": "ou",
      "cm.loginOk": "Tu es connect\xE9.",
      "cm.loginBad": "Ce lien a expir\xE9 ou a d\xE9j\xE0 \xE9t\xE9 utilis\xE9.",
      "shop.payMixed": "Payer : {w} cagnotte + {c} carte",
      "adm.st.new": "Nouvelle",
      "adm.st.ordered": "Command\xE9e",
      "adm.st.shipped": "Envoy\xE9e",
      "adm.st.cancelled": "Annul\xE9e",
      "trial.ends": "Ton essai gratuit se termine le {day} ; ensuite l'abonnement commence : {price}. Si tu n'en veux pas, tu peux r\xE9silier aujourd'hui.",
      "pro.tl.day5B": "Nous te le rappelons dans l'app 2 jours avant la fin",
      "ch.made": "Faite pour les lacs suisses",
      "cm.allCH": "Toute la Suisse",
      "cm.emptyFeed": "Pas encore de publication. Partage la premi\xE8re prise !",
      "cm.like": "Petri Heil",
      "cm.comments": "Commentaires",
      "cm.showComments": "Commentaires ({n})",
      "cm.loadMore": "Charger plus",
      "cm.featured": "Profil \xE0 la une",
      "cm.menu": "Options",
      "cm.noComments": "Pas encore de commentaire. \xC9cris le premier.",
      "cm.writeComment": "\xC9crire un commentaire\u2026",
      "cm.send": "Envoyer",
      "cm.noPosts": "Pas encore de publication.",
      "cm.caption": "Description",
      "cm.captionPh": "Comment l'as-tu prise ? App\xE2t, heure, m\xE9t\xE9o\u2026",
      "cm.length": "Longueur (cm)",
      "jr.shareCommunity": "Partager dans la communaut\xE9",
      "im.title": "Inviter rapporte : le calcul",
      "im.friends": "Amis",
      "im.monthlyPlan": "Abonnement mensuel",
      "im.yearlyPlan": "Abonnement annuel",
      "im.sets": "Exemple : 10 amis en mensuel rapportent {n} sets drop shot \xE0 {set} par an.",
      "im.note": "15 % par paiement : {m} en mensuel, {y} en annuel. Seulement quand ton ami paie vraiment.",
      "adm.orders": "Commandes ({n})",
      "adm.none": "Pas encore de commande.",
      "shop.walletHas": "Dans ta cagnotte : {v}",
      "shop.payWallet": "Payer avec la cagnotte : {v}",
      "shop.ordered": "Commande re\xE7ue. Nous la passons chez Decathlon et l'envoyons \xE0 ton adresse.",
      "shop.orderFail": "Commande impossible. V\xE9rifie l'adresse et r\xE9essaie.",
      "shop.a.name": "Nom et pr\xE9nom",
      "shop.a.street": "Rue et num\xE9ro",
      "shop.a.zip": "NPA",
      "shop.a.city": "Localit\xE9",
      "qc.petri": "Petri Heil, {name} ! Montre-le \xE0 un ami p\xEAcheur.",
      "qc.petri0": "Petri Heil ! Montre-le \xE0 un ami p\xEAcheur.",
      "wl.title": "Ma cagnotte",
      "wl.pitch": "Invite des amis p\xEAcheurs : \xE0 chacun de leurs paiements, 15 % vont dans ta cagnotte. Tu l'utilises pour commander du mat\xE9riel.",
      "wl.yourCode": "Ton code d'invitation",
      "wl.invite": "Inviter un ami",
      "wl.active": "amis actifs",
      "wl.perMonth": "par mois actuellement",
      "wl.pending": "en attente",
      "wl.toOrder": "Encore {v} pour ta premi\xE8re commande (minimum CHF 30)",
      "wl.canOrder": "Tu peux commander avec ta cagnotte",
      "wl.codePh": "Code d'invitation (si tu en as un)",
      "wl.redeem": "Utiliser",
      "wl.claimed": "Code ajout\xE9, merci !",
      "wl.rules": "Le cr\xE9dit n'est ajout\xE9 que les jours o\xF9 ton ami paie et devient utilisable apr\xE8s 14 jours. Un paiement rembours\xE9 annule le cr\xE9dit. Le solde n'est pas vers\xE9 en esp\xE8ces, il sert \xE0 commander du mat\xE9riel. Tu gagnes uniquement sur les personnes que tu as invit\xE9es directement.",
      "wl.shareText": "{name} t'invite sur Bisszyt : la meilleure heure de touche selon le lac, le vent et la temp\xE9rature de l'eau. Mon code : {code}",
      "wl.st.none": "pas commenc\xE9",
      "wl.st.trial": "en essai",
      "wl.st.active": "actif",
      "wl.st.past_due": "paiement en attente",
      "wl.st.canceled": "arr\xEAt\xE9",
      "wl.e.code": "Code invalide.",
      "wl.e.already": "Tu as d\xE9j\xE0 un code d'invitation.",
      "wl.e.too_late": "Un code ne peut \xEAtre ajout\xE9 que dans les 7 jours suivant l'inscription.",
      "wl.e.already_paying": "Impossible d'ajouter un code apr\xE8s l'abonnement.",
      "wl.e.unknown": "Ce code est introuvable.",
      "wl.e.self": "Tu ne peux pas utiliser ton propre code.",
      "pro.tl.today": "Aujourd'hui",
      "pro.tl.todayB": "Tout est ouvert, CHF 0",
      "pro.tl.day5": "Jour 5",
      "pro.tl.day7": "Jour 7",
      "pro.tl.day7B": "L'abonnement commence : {v} ; r\xE9siliable \xE0 tout moment",
      "pro.manage": "G\xE9rer l'abonnement",
      "pro.fail": "Un probl\xE8me est survenu. R\xE9essaie.",
      "gate.kicker": "Gr\xFCezi ! Aujourd'hui \xE0 ton poste :",
      "gate.window": "Meilleure heure {w}",
      "gate.noWindow": "Pas de bonne fen\xEAtre nette aujourd'hui",
      "gate.score": "Note du jour {n}/100",
      "shop.title": "Sets de montage",
      "shop.intro": "Tout ce qu'une m\xE9thode demande, dans une liste. Les produits sont command\xE9s pour toi chez Decathlon Suisse et envoy\xE9s \xE0 ton adresse.",
      "shop.setFor": "Set pour {tech}",
      "shop.partsOnly": "Accessoires seulement",
      "shop.complete": "Avec canne + moulinet",
      "shop.view": "Voir chez Decathlon",
      "shop.add": "Ajouter au panier",
      "shop.added": "Ajout\xE9 au panier",
      "shop.cart": "Panier",
      "shop.clear": "Vider",
      "shop.total": "Total",
      "shop.left": "Encore {v} pour commander (minimum CHF 30)",
      "shop.ready": "Commande possible",
      "shop.order": "Commander",
      "shop.soon": "Commande, cagnotte et paiement ouvrent avec le lancement sur l'App Store / Google Play.",
      "shop.note": "Prix de decathlon.ch au {date}, susceptibles de changer ; le prix au moment de la commande fait foi. Les images sont des dessins du type d'article, pas des photos.",
      "shop.patent": "Les leurres demandent un permis sur de nombreux lacs ; v\xE9rifie les r\xE8gles du lac.",
      "shop.openSet": "Set pour cette m\xE9thode : {v}",
      "shop.myRods": "Mes cannes",
      "gk.rod": "Canne : lance l'app\xE2t et transmet la touche",
      "gk.reel": "Moulinet : tient le fil et ram\xE8ne le poisson",
      "gk.braid": "Tresse : sans \xE9lasticit\xE9, la touche arrive directement",
      "gk.fluoro": "Bas de ligne fluorocarbone : presque invisible dans l'eau",
      "gk.dsweight": "Plomb drop shot : garde le montage au fond",
      "gk.hook": "Hame\xE7ons : pour drop shot et wacky",
      "gk.softbait": "Leurre souple : imite un petit poisson",
      "gk.jighead": "T\xEAte plomb\xE9e : poids et hame\xE7on en un",
      "gk.leader": "Bas de ligne acier : indispensable contre les dents du brochet",
      "gk.shadset": "Leurres souples mont\xE9s",
      "set.privacy": "Confidentialit\xE9",
      "cm.joinHint": "Un geste pour te connecter et partager ta prise",
      "cm.post": "Partager ma prise",
      "cm.latest": "Derni\xE8res prises de la communaut\xE9",
      "cm.ctaLive": "Partage la photo de ta prise et, si tu veux, le poste, pour que les autres p\xEAcheurs la voient.",
      "cm.delete": "Supprimer",
      "cm.report": "Signaler",
      "cm.reported": "Signal\xE9, merci.",
      "cm.posted": "Partag\xE9 !",
      "cm.signinT": "Se connecter",
      "cm.signinB": "Connecte-toi pour partager ta prise. Nous gardons seulement ton nom et ton e-mail ; num\xE9ro et poste sont facultatifs.",
      "cm.signinFail": "\xC9chec de la connexion. R\xE9essaie.",
      "cm.signinPrivacy": "Tu peux supprimer ton compte et toutes tes publications \xE0 tout moment dans R\xE9glages > Profil.",
      "cm.needPhoto": "Choisis une photo.",
      "cm.postFail": "Partage impossible. V\xE9rifie ta connexion et r\xE9essaie.",
      "cm.pickPhoto": "Choisir une photo",
      "cm.species": "Poisson",
      "cm.date": "Date",
      "cm.place": "Poste",
      "cm.placeNote": "La position exacte n'est pas enregistr\xE9e, seulement le nom du poste que tu \xE9cris. Les donn\xE9es de position de la photo sont supprim\xE9es avant l'envoi.",
      "cm.sending": "Envoi\u2026",
      "cm.publish": "Partager",
      "pf.account": "Connect\xE9 : {email}",
      "pf.signout": "Se d\xE9connecter",
      "pf.delAccount": "Supprimer le compte",
      "pf.delConfirm": "S\xFBr ? Touche encore : le compte et toutes les publications seront supprim\xE9s",
      "pf.syncFail": "Impossible d'enregistrer le profil dans ton compte.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, garde une longueur d'avance \xE0 chaque sortie",
      "pro.sub": "Essaie {n} jours gratuitement, puis continue \xE0 l'ann\xE9e ou au mois.",
      "pro.yearly": "Annuel",
      "pro.monthly": "Mensuel",
      "pro.year": "an",
      "pro.month": "mois",
      "pro.perMonth": "seulement {v} par mois",
      "pro.vsMonthly": "{v} par an avec le plan mensuel",
      "pro.flex": "R\xE9siliable chaque mois",
      "pro.value": "{m} par mois : moins qu'une bo\xEEte de leurres souples chez Decathlon ({p}). En \xE9change, chaque jour pendant un an le bon moment et le bon montage.",
      "pro.f.ch": "Toute la Suisse : r\xE8gles officielles de 36 lacs, p\xE9riodes de protection, tailles minimales",
      "pro.f.days": "Pr\xE9visions sur 10 jours : vent, rafales, pluie, pression heure par heure",
      "pro.f.water": "Temp\xE9rature de l'eau et carte des profondeurs pour 22 lacs",
      "pro.f.best": "Chaque jour les meilleures heures de touche et l'analyse du poisson cibl\xE9",
      "pro.f.tackle": "Mat\xE9riel adapt\xE9 aux conditions : 15 m\xE9thodes, poids, couleur, animation",
      "pro.f.map": "Ton poste sur la carte, points de rive et itin\xE9raire",
      "pro.f.log": "Carnet de prises et pr\xE9vision qui apprend de tes prises",
      "pro.f.community": "Communaut\xE9 : prises et postes des autres p\xEAcheurs",
      "pro.f.noads": "Utilisation illimit\xE9e, sans publicit\xE9",
      "pro.cta": "Commencer {n} jours gratuits",
      "pro.soon": "L'abonnement d\xE9marre avec le lancement sur l'App Store et Google Play. D'ici l\xE0, tout est ouvert gratuitement.",
      "pf.createT": "Cr\xE9e ton profil",
      "pf.createB": "Ton pr\xE9nom suffit : l'app s'adresse \xE0 toi par ton nom. Photo, num\xE9ro et coin pr\xE9f\xE9r\xE9 seulement si tu veux.",
      "pf.create": "Cr\xE9er",
      "pf.edit": "Modifier",
      "pf.phonePublic": "visible par les autres p\xEAcheurs",
      "pf.phoneHidden": "masqu\xE9",
      "pf.needName": "Indique ton nom.",
      "pf.badEmail": "L'adresse e-mail semble invalide.",
      "pf.badPhone": "Le num\xE9ro de t\xE9l\xE9phone semble invalide.",
      "pf.badPhoto": "La photo n'a pas pu \xEAtre lue.",
      "pf.photo": "Photo",
      "pf.photoRemove": "Retirer",
      "pf.name": "Nom",
      "pf.email": "E-mail",
      "pf.phone": "T\xE9l\xE9phone",
      "pf.optional": "facultatif",
      "pf.showPhone": "Montrer mon num\xE9ro aux autres p\xEAcheurs (pour p\xEAcher ensemble)",
      "pf.spot": "Coin pr\xE9f\xE9r\xE9",
      "pf.useSpot": "Poste actuel",
      "pf.local": "Ton profil est pour l'instant enregistr\xE9 uniquement sur cet appareil. Quand les comptes arriveront, tu pourras le transf\xE9rer.",
      "pf.save": "Enregistrer",
      "pf.cancel": "Annuler",
      "pf.delete": "Supprimer le profil",
      "pf.askT": "On fait connaissance ?",
      "pf.askB": "Tu utilises Bisszyt depuis quelques jours. Avec ton pr\xE9nom, l'app te parle personnellement. 10 secondes, le reste est facultatif.",
      "pf.later": "Plus tard",
      "gr.m": "Bonjour, {name}",
      "gr.d": "Bon apr\xE8s-midi, {name}",
      "gr.e": "Bonsoir, {name}",
      "gr.n": "Bonne nuit, {name}",
      "share.cta": "Envoyer \xE0 un ami p\xEAcheur",
      "share.text": "Avec cette app je vois la meilleure heure de touche selon le lac, le vent et la temp\xE9rature de l'eau. Regarde :",
      "share.textName": "{name} te recommande Bisszyt : la meilleure heure de touche selon le lac, le vent et la temp\xE9rature de l'eau, et le bon montage.",
      "share.copied": "Lien copi\xE9",
      "cm.tab": "Communaut\xE9",
      "cm.dev": "D\xE9veloppeur de l'app",
      "cm.spot": "Coin pr\xE9f\xE9r\xE9",
      "cm.posts": "Publications : {n}",
      "cm.verified": "Compte v\xE9rifi\xE9",
      "cm.ctaT": "Montre aussi ta prise ici",
      "cm.ctaB": "Bient\xF4t chacun pourra ouvrir un profil : partager sa prise en photo, montrer son coin pr\xE9f\xE9r\xE9 s'il le souhaite et p\xEAcher avec d'autres p\xEAcheurs. Note d\xE9j\xE0 tes prises dans le carnet.",
      "cm.ctaBtn": "Noter ma prise",
      "tk.noneGood": "Aucune m\xE9thode ne convient vraiment \xE0 cette heure et \xE0 ce poste ; ci-dessous la moins mauvaise.",
      "tk.weak": "Faible en ce moment ({n})",
      "tk.fit": "Ad\xE9quation {n}",
      "tk.freeArtificial": "Sans permis (p\xEAche libre), de nombreux lacs n'autorisent que l'app\xE2t naturel (p. ex. Bodensee, Walensee, Z\xFCrichsee). Les leurres comme le jig, le drop shot ou la cuiller demandent en g\xE9n\xE9ral un permis ; v\xE9rifiez les r\xE8gles du lac.",
      "tk.freeNatural": "App\xE2t naturel : le type que la p\xEAche libre sans permis autorise sur de nombreux lacs (p. ex. Bodensee, Walensee, Z\xFCrichsee) ; d\xE9tails selon le lac.",
      "tk.lakeGear": "{lake} : r\xE8gles officielles du mat\xE9riel",
      "adv.c.worm": "Ver frais ou asticots",
      "adv.c.deadbait": "Petits poissons du m\xEAme lac (v\xE9rifiez les r\xE8gles)",
      "adv.s.still": "Laisser immobile, bouger tr\xE8s l\xE9g\xE8rement de temps en temps"
    };
  }
});

// ../src/i18n/pt.ts
var pt;
var init_pt = __esm({
  "../src/i18n/pt.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    pt = {
      "app.updated": "Atualizado {age}",
      "app.loading": "A carregar\u2026",
      "app.auto": "autom\xE1tico a cada 10 min",
      "app.newVersion": "Est\xE1 dispon\xEDvel uma nova vers\xE3o.",
      "app.update": "Atualizar",
      "app.refresh": "Recarregar",
      "tab.panel": "Resumo",
      "tab.forecast": "Previs\xE3o",
      "tab.fish": "Peixes",
      "tab.map": "Mapa",
      "tab.more": "Di\xE1rio",
      "spot.select": "Escolher local",
      "spot.fromMap": "Escolher no mapa",
      "spot.main": "Halbinsel Au \xB7 Pont\xE3o",
      "err.section": "N\xE3o foi poss\xEDvel carregar esta sec\xE7\xE3o",
      "err.retry": "Tentar de novo",
      "time.now": "agora mesmo",
      "time.min": "h\xE1 {n} min",
      "time.hour": "h\xE1 {n} h",
      "time.day": "h\xE1 {n} dias",
      "day.today": "Hoje",
      "day.tomorrow": "Amanh\xE3",
      "slot.sabah": "Manh\xE3",
      "slot.ogle": "Meio-dia",
      "slot.os": "Tarde",
      "slot.aksam": "Noite",
      "slot.past": "Passado",
      "kind.MEASURED": "Medido",
      "kind.FORECAST": "Previs\xE3o",
      "kind.MODELLED": "Modelo",
      "kind.DERIVED": "Calculado",
      "kind.HEURISTIC": "Regra pr\xE1tica",
      "kind.HISTORICAL": "Hist\xF3rico",
      "kind.UNAVAILABLE": "Sem dados",
      "src.live": "atualizado",
      "src.cached": "em cache",
      "src.error": "erro",
      "src.loading": "a carregar",
      "lvl.iyi": "Bom",
      "lvl.orta": "M\xE9dio",
      "lvl.kotu": "Mau",
      "lvl.yok": "Sem dados",
      "score.veryGood": "Muito bom",
      "score.good": "Bom",
      "score.ok": "M\xE9dio",
      "score.weak": "Fraco",
      "score.blocked": "N\xE3o adequado",
      "dayT.veryGood": "Dia muito bom",
      "dayT.good": "Bom dia de pesca",
      "dayT.ok": "Dia m\xE9dio",
      "dayT.weak": "Dia fraco",
      "r.wind.calm": "Calmo",
      "r.wind.light": "Fraco",
      "r.wind.moderate": "Moderado",
      "r.wind.fresh": "Fresco",
      "r.wind.strong": "Muito forte",
      "r.gust.ok": "Tranquilo",
      "r.gust.care": "Cuidado",
      "r.gust.hard": "Fortes",
      "r.gust.danger": "Perigosas",
      "r.rain.dry": "Seco",
      "r.rain.light": "Muito fraca",
      "r.rain.rain": "Chuvoso",
      "r.rain.heavy": "Chuva forte",
      "r.press.falling": "A descer",
      "r.press.steady": "Est\xE1vel",
      "r.press.rising": "A subir depressa",
      "r.side.on": "do lago para a margem",
      "r.side.off": "da terra para o lago",
      "r.side.cross": "ao longo da margem",
      "r.noData": "Sem dados",
      "dir.variable": "Sem dire\xE7\xE3o (muito fraco)",
      "dir.0": "De norte",
      "dir.1": "De nor-nordeste",
      "dir.2": "De nordeste",
      "dir.3": "De l\xE9s-nordeste",
      "dir.4": "De leste",
      "dir.5": "De l\xE9s-sudeste",
      "dir.6": "De sudeste",
      "dir.7": "De su-sudeste",
      "dir.8": "De sul",
      "dir.9": "De su-sudoeste",
      "dir.10": "De sudoeste",
      "dir.11": "De o\xE9s-sudoeste",
      "dir.12": "De oeste",
      "dir.13": "De o\xE9s-noroeste",
      "dir.14": "De noroeste",
      "dir.15": "De nor-noroeste",
      "face.0": "norte",
      "face.1": "nor-nordeste",
      "face.2": "nordeste",
      "face.3": "l\xE9s-nordeste",
      "face.4": "leste",
      "face.5": "l\xE9s-sudeste",
      "face.6": "sudeste",
      "face.7": "su-sudeste",
      "face.8": "sul",
      "face.9": "su-sudoeste",
      "face.10": "sudoeste",
      "face.11": "o\xE9s-sudoeste",
      "face.12": "oeste",
      "face.13": "o\xE9s-noroeste",
      "face.14": "noroeste",
      "face.15": "nor-noroeste",
      "wx.clear": "Limpo",
      "wx.partly": "Parcialmente nublado",
      "wx.cloud": "Encoberto",
      "wx.fog": "Nevoeiro",
      "wx.drizzle": "Chuvisco",
      "wx.rain": "Chuva",
      "wx.snow": "Neve",
      "wx.showers": "Aguaceiros",
      "wx.snowShowers": "Aguaceiros de neve",
      "wx.storm": "Trovoada",
      "wx.variable": "Vari\xE1vel",
      "wx.unknown": "Desconhecido",
      "q.wind": "Vento",
      "q.gust": "Rajadas",
      "q.rain": "Chuva",
      "q.pressure": "Press\xE3o",
      "q.air": "Ar",
      "q.water": "\xC1gua",
      "q.waterModel": "\xC1gua (modelo)",
      "q.feels": "sensa\xE7\xE3o {v}\xB0",
      "q.cloud": "nuvens {v}%",
      "q.time": "Hora",
      "u.kmh": "km/h",
      "d.bestHour": "Melhor hora {time} \xB7 {species}",
      "d.legend.good": "Bom",
      "d.legend.ok": "M\xE9dio",
      "d.legend.weak": "Fraco",
      "d.legend.none": "N\xE3o adequado / noite",
      "d.wxStrip": "Tempo por hora",
      "d.week": "10 dias",
      "d.farNote": "Dia distante: s\xF3 o modelo ECMWF, pode mudar \xE0 medida que a data se aproxima. Os dados atualizam a cada 10 minutos.",
      "d.farTag": "1 modelo",
      "d.hourly": "Per\xEDodos do dia",
      "d.bestTag": "Melhor dia",
      "d.statWind": "Vento, km/h",
      "d.statGust": "Rajadas, km/h",
      "d.bySpecies": "Por esp\xE9cie",
      "d.nowMeasured": "Medido {time} ({age}) \xB7 esta\xE7\xE3o {station}, {km} km",
      "d.depth": "Profundidade do pont\xE3o para o lago",
      "d.sources": "Fontes de dados e atualidade",
      "d.danger": "{what} previsto por volta das {time}.",
      "d.dangerStorm": "Trovoada",
      "d.dangerGust": "Rajadas perigosas ({v} km/h)",
      "d.best.great": "Melhor {ranges}",
      "d.best.good": "Bom: {ranges}",
      "d.best.none": "Nenhum per\xEDodo claramente bom",
      "d.flag.storm": "risco de trovoada",
      "d.flag.gusty": "rajadas fortes",
      "d.flag.rainy": "chuvoso",
      "d.and": " e ",
      "slot.bestAt": "Melhor: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Pont\xE3o",
      "p.lake": "lago",
      "p.light": "Cana leve (~30 m de lan\xE7amento): fundo a cerca de {d} m",
      "p.heavy": "Jig pesado (~50 m de lan\xE7amento): fundo a cerca de {d} m",
      "p.shallow": "Os primeiros {m} m de \xE1gua baixa n\xE3o est\xE3o medidos (menos de 5 m).",
      "p.loading": "A carregar dados de profundidade\u2026",
      "p.none": "N\xE3o h\xE1 perfil de profundidade para este local.",
      "h.close": "Fechar",
      "h.why": "{label} \u2014 porqu\xEA?",
      "h.model": "Modelo: {m} \xB7 A pontua\xE7\xE3o \xE9 uma regra pr\xE1tica, n\xE3o uma garantia de captura.",
      "h.windIs": "O vento sopra {side}.",
      "h.lastModel": "(\xFAltimo valor do modelo)",
      "f.numbers": "Valores por hora",
      "f.hideNumbers": "Ocultar valores",
      "f.colorNote": "Cor: verde bom, amarelo m\xE9dio, vermelho mau. Vento e rajadas em km/h, chuva em mm/h. Toque numa linha \u2192 detalhes dessa hora.",
      "f.models": "Que modelo \xE9 usado?",
      "f.hideModels": "Ocultar info do modelo",
      "f.hours": "{n} horas",
      "f.noData": "sem dados",
      "f.modelsNote": "Para cada hora usa-se o modelo dispon\xEDvel mais preciso: {list}.",
      "fi.goodHours": "Horas boas: {ranges}",
      "fi.noGood": "N\xE3o h\xE1 horas claramente boas para esta esp\xE9cie.",
      "fi.peak": "pico {time}",
      "fi.note": "Toque numa barra colorida \u2192 explica\xE7\xE3o dessa hora. A pontua\xE7\xE3o \xE9 uma regra pr\xE1tica. Tem {n} registos.",
      "fi.learnOn": "A pontua\xE7\xE3o agora tamb\xE9m tem em conta as suas capturas.",
      "fi.learnOff": "Ap\xF3s 20 registos a pontua\xE7\xE3o come\xE7a a aprender com as suas capturas.",
      "fi.mine": "Do seu di\xE1rio",
      "fi.insight": "{species}: a maioria das suas capturas com vento de {wind} km/h e de {slot} ({n} registos).",
      "fi.techniques": "T\xE9cnicas para {species}",
      "hb.early": "madrugada",
      "hb.morning": "manh\xE3",
      "hb.noon": "meio do dia",
      "hb.afternoon": "tarde",
      "hb.evening": "noite",
      "fx.safety": "Seguran\xE7a",
      "fx.gust": "Rajadas",
      "fx.hours": "Hor\xE1rio permitido",
      "fx.season": "\xC9poca",
      "fx.wind": "Vento",
      "fx.onshore": "Vento para a margem",
      "fx.offshore": "Vento de terra",
      "fx.cross": "Vento lateral",
      "fx.side": "Orienta\xE7\xE3o da margem",
      "fx.waves": "Ondas",
      "fx.light": "Luz",
      "fx.pressure": "Press\xE3o",
      "fx.water": "Temperatura da \xE1gua",
      "fx.wtrend": "Tend\xEAncia da \xE1gua",
      "fx.cloud": "Nebulosidade",
      "fx.rain": "Chuva",
      "fx.depth": "Profundidade",
      "fx.personal": "Os seus registos",
      "fx.closed": "Defeso",
      "fd.closed": "Esta esp\xE9cie est\xE1 agora em defeso neste lago \u2014 devolva qualquer captura imediatamente.",
      "fd.protected": "Esta esp\xE9cie est\xE1 protegida todo o ano neste lago.",
      "fd.storm": "Trovoada prevista \u2014 uma cana de carbono atrai raios, saia da margem.",
      "fd.gustDanger": "Rajadas de {v} km/h \u2014 perigoso.",
      "fd.gustCare": "Rajadas de {v} km/h \u2014 lan\xE7amento e controlo dif\xEDceis.",
      "fd.hours": "Fora do hor\xE1rio de pesca permitido neste lago.",
      "fd.spawn": "Poss\xEDvel \xE9poca de desova \u2014 manuseie os peixes com cuidado, pense em devolv\xEA-los.",
      "fd.season.top": "\xC9poca muito boa (alimenta\xE7\xE3o de outono).",
      "fd.season.good": "Boa \xE9poca.",
      "fd.season.weak": "\xC9poca fraca \u2014 peixes fundos e ap\xE1ticos.",
      "fd.season.mid": "\xC9poca m\xE9dia.",
      "fd.wind.none": "Sem dados de vento.",
      "fd.wind.calm": "Calmo ({v} km/h) \u2014 lan\xE7amento f\xE1cil, contacto claro com o fundo.",
      "fd.wind.light": "Vento fraco ({v} km/h) \u2014 bom.",
      "fd.wind.fresh": "Vento fresco ({v} km/h) \u2014 o contacto com o fundo com amostras leves fica dif\xEDcil.",
      "fd.wind.strong": "Vento muito forte ({v} km/h) \u2014 dif\xEDcil de controlar.",
      "fd.onshore": "O vento sopra do lago para a margem: o peixe-pasto \xE9 empurrado para a margem.",
      "fd.onshoreStrong": "Vento forte para a margem: ondas e salpicos, cuidado.",
      "fd.offshore": "O vento sopra da terra para o lago: a \xE1gua junto \xE0 margem fica calma.",
      "fd.cross": "Vento lateral: deriva ligeira, f\xE1cil de controlar.",
      "fd.side.unknown": "Orienta\xE7\xE3o da margem desconhecida ou vento muito fraco.",
      "fd.waves": "Ondas estimadas ~{cm} cm ({km} km de \xE1gua livre a barlavento) \u2014 amostras leves dif\xEDceis de controlar.",
      "fd.light.twilight": "Amanhecer ou anoitecer \u2014 o momento mais ativo.",
      "fd.light.nightZander": "Escurid\xE3o \u2014 agora o l\xFAcio-perca ca\xE7a.",
      "fd.light.night": "Escurid\xE3o \u2014 esta esp\xE9cie ca\xE7a \xE0 vista, pouca atividade.",
      "fd.light.bright": "Sol forte do meio-dia \u2014 o l\xFAcio-perca recua para o fundo.",
      "fd.light.soft": "Dia encoberto \u2014 luz suave.",
      "fd.press.falling": "Press\xE3o a descer ({v} hPa / 3 h) \u2014 alimenta\xE7\xE3o antes da frente.",
      "fd.press.rising": "Press\xE3o a subir depressa (+{v} hPa / 3 h) \u2014 calmaria ap\xF3s a frente.",
      "fd.press.post": "+{v} hPa em 24 h \u2014 ap\xF3s uma frente.",
      "fd.press.steady": "Press\xE3o est\xE1vel.",
      "fd.water.ok": "{v} \xB0C (modelo) \u2014 adequada.",
      "fd.water.out": "{v} \xB0C (modelo) \u2014 fora do intervalo preferido de {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Temperatura da \xE1gua indispon\xEDvel.",
      "fd.wtrend.cool": "A \xE1gua est\xE1 a arrefecer ({v} \xB0C/dia).",
      "fd.wtrend.warm": "A \xE1gua est\xE1 a aquecer (+{v} \xB0C/dia).",
      "fd.cloud": "C\xE9u encoberto ({v}%).",
      "fd.rain.mod": "Chuva cont\xEDnua {v} mm/h \u2014 mais dif\xEDcil controlar a amostra e ficar na margem.",
      "fd.rain.shower": "Aguaceiros: ar inst\xE1vel, poss\xEDveis rajadas s\xFAbitas.",
      "fd.rain.risk": "Probabilidade de chuva {v}\xA0%.",
      "fd.rain.heavy": "Chuva forte {v} mm/h \u2014 mau para pescar da margem.",
      "fd.rain.light": "Chuva fraca {v} mm/h \u2014 pouco afeta o toque.",
      "fd.depth.none": "N\xE3o h\xE1 \xE1gua medida com mais de 5 m ao alcance do lan\xE7amento.",
      "fd.depth.pike": "~{v} m ao alcance do lan\xE7amento \u2014 o l\xFAcio tamb\xE9m usa a quebra.",
      "fd.depth.drop": "~{v} m ao alcance do lan\xE7amento \u2014 vantagem da quebra de fundo.",
      "fd.personal.pos": "J\xE1 apanhou peixe muitas vezes em condi\xE7\xF5es parecidas.",
      "fd.personal.neg": "Tem poucos registos nestas condi\xE7\xF5es.",
      "m.layerMap": "Mapa",
      "m.layerAir": "Foto a\xE9rea",
      "m.layerDepth": "Profundidade (cor + batim\xE9tricas 10 m)",
      "m.layerHill": "Relevo do fundo",
      "m.picked": "Ponto escolhido",
      "m.checking": "a verificar o cant\xE3o\u2026",
      "m.namePh": "Nome do local (p. ex. ponta do pont\xE3o)",
      "m.save": "Guardar como local",
      "m.added": "Adicionado e selecionado.",
      "m.spotN": "Local {n}",
      "m.saved": "Locais guardados",
      "m.delete": "Eliminar",
      "m.about": "Sobre os dados de profundidade",
      "m.locating": "A obter a localiza\xE7\xE3o\u2026",
      "m.noGeo": "A localiza\xE7\xE3o n\xE3o \xE9 suportada.",
      "m.geoAcc": "Precis\xE3o \xB1{m} m (a localiza\xE7\xE3o fica no dispositivo).",
      "m.geoErr": "Localiza\xE7\xE3o indispon\xEDvel: {e}",
      "m.main": "Pont\xE3o de Au",
      "qc.button": "Captura",
      "qc.saved": "{species} guardado \u2014 adicione foto e medida mais tarde em Di\xE1rio \u203A Hist\xF3rico.",
      "qc.failed": "N\xE3o foi poss\xEDvel guardar: {e}",
      "sp.Egli": "Perca",
      "sp.Zander": "L\xFAcio-perca",
      "sp.Hecht": "L\xFAcio",
      "sp.Forelle": "Truta",
      "sp.Felchen": "Cor\xE9gono",
      "sp.Seesaibling": "Salvelino-\xE1rtico",
      "sp.\xC4sche": "Peixe-sombra (\xC4sche)",
      "sp.Di\u011Fer": "Outro",
      "mo.journal": "Capturas",
      "mo.notify": "Notifica\xE7\xF5es",
      "mo.guide": "Valores",
      "mo.rules": "Regras",
      "mo.tackle": "Material",
      "mo.reliability": "Fiabilidade",
      "mo.sources": "Fontes",
      "j.new": "Nova",
      "j.history": "Hist\xF3rico",
      "j.stats": "Estat\xEDsticas",
      "j.count": "Quantidade",
      "j.length": "Comprimento (cm)",
      "j.weight": "Peso (g)",
      "j.technique": "T\xE9cnica (drop shot, jig\u2026)",
      "j.bait": "Amostra / cor / peso",
      "j.note": "Nota",
      "j.when": "Hora (vazio = agora)",
      "j.photo": "Adicionar foto",
      "j.save": "Guardar",
      "j.autoNote": "Tempo, vento, press\xE3o e temperatura da \xE1gua dessa hora s\xE3o adicionados automaticamente. Tudo fica apenas neste dispositivo.",
      "j.all": "Todos",
      "j.total": "peixes no total",
      "j.days": "dias",
      "j.bySpecies": "Por esp\xE9cie",
      "j.byMonth": "Por m\xEAs",
      "j.biggest": "Maior peixe",
      "j.biggestLen": "o maior {cm} cm",
      "j.export": "Exportar (JSON)",
      "j.fish": "{n} peixes",
      "j.delete": "Eliminar",
      "j.confirm": "Sim, eliminar",
      "j.cancel": "Cancelar",
      "j.saveFail": "N\xE3o foi poss\xEDvel guardar: {e}",
      "n.title": "Notifica\xE7\xF5es",
      "n.homescreen": "Para notifica\xE7\xF5es no iPhone: Safari \u2192 Partilhar \u2192 Adicionar ao ecr\xE3 principal, depois abra a app a partir do ecr\xE3 principal.",
      "n.unsupported": "Este dispositivo n\xE3o suporta Web Push (\xE9 preciso iOS 16.4 ou posterior).",
      "n.storm": "Aviso de trovoada e rajadas perigosas (12 horas antes)",
      "n.daily": "Todas as noites \xE0s 19:00 \u2014 a melhor hora de amanh\xE3",
      "n.enable": "Ativar notifica\xE7\xF5es",
      "n.test": "Enviar teste",
      "n.disable": "Desativar",
      "n.on": "Ativadas \u2713",
      "n.off": "Desativadas.",
      "n.testOk": "Notifica\xE7\xE3o de teste enviada \u2713",
      "n.testFail": "O teste falhou.",
      "n.note": "Os avisos s\xE3o calculados para o local principal Au. O aviso de trovoada \xE9 uma regra da app, n\xE3o um aviso oficial.",
      "n.denied": "Permiss\xE3o de notifica\xE7\xF5es n\xE3o concedida (Defini\xE7\xF5es do iPhone \u2192 Notifica\xE7\xF5es \u2192 Bisszyt).",
      "n.noDevice": "Este dispositivo ou navegador n\xE3o suporta notifica\xE7\xF5es.",
      "n.server": "Falhou o registo no servidor (HTTP {s}).",
      "g.title": "O que significam os valores?",
      "g.wind": "Vento 0\u201315 km/h \xE9 bom (calmaria inclu\xEDda): lan\xE7amento f\xE1cil, contacto claro com o fundo. 15\u201322 m\xE9dio, acima de 22 mau.",
      "g.gust": "Rajadas abaixo de 30 tranquilas, 30\u201340 cuidado, acima de 40 mau, acima de 55 perigoso.",
      "g.dir": "Dire\xE7\xE3o = de onde vem o vento; a seta mostra para onde sopra. O vento para a margem empurra o peixe-pasto para o pont\xE3o.",
      "g.rain": "Chuva: menos de 0,5 mm por hora conta como seco, acima de 2 mm \xE9 forte.",
      "g.press": "Press\xE3o: est\xE1vel ou a descer devagar \xE9 bom; subir mais de 2 hPa em 3 horas (ap\xF3s uma frente) \xE9 mau.",
      "g.ownRules": "Estes limites s\xE3o regras pr\xE1ticas da app, n\xE3o valores oficiais.",
      "g.water": "Temperatura da \xE1gua (preferida por esp\xE9cie)",
      "g.colors": "Cores da pontua\xE7\xE3o",
      "g.colorsText": "70 ou mais bom (80+ muito bom) \xB7 55\u201369 m\xE9dio \xB7 abaixo de 55 fraco \xB7 cinzento: noite, fora do hor\xE1rio permitido ou trovoada",
      "g.pressRow": "est\xE1vel / a descer",
      "g.pressBad": "a subir depressa",
      "push.stormTitle": "Au: aviso de trovoada",
      "push.storm": "{what}, por volta das {hour}:00.",
      "push.thunder": "Trovoada",
      "push.gust": "Rajadas perigosas de {v} km/h",
      "push.dailyTitle": "Amanh\xE3 em Au",
      "push.daily": "Melhor amanh\xE3: por volta das {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "As notifica\xE7\xF5es funcionam \u2713",
      "bite.tackleFor": "Montagem: {species}",
      "bite.title": "O que est\xE1 a picar aqui?",
      "bite.at": "para as {time}",
      "bite.rodYours": "A sua cana: {rod}",
      "bite.rodGeneric": "Cana recomendada: a\xE7\xE3o de {range} g",
      "bite.why": "Porqu\xEA esta montagem?",
      "bite.others": "Outras esp\xE9cies",
      "leg.open": "Permitido",
      "leg.closed": "Defeso ({from}\u2013{to})",
      "leg.protected": "Protegido todo o ano",
      "leg.min": "m\xEDn. {cm} cm",
      "leg.limit": "{n} por dia",
      "leg.noLimit": "sem limite di\xE1rio",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Cores naturais (verde, castanho, prateado)",
      "adv.c.bright": "Cores vivas (chartreuse, laranja, branco)",
      "adv.c.dark": "Cores escuras ou UV (preto, roxo, UV)",
      "adv.s.slow": "Recolha muito lenta, pausas longas",
      "adv.s.normal": "Ritmo normal, pausas curtas",
      "adv.s.fast": "Recolha mais r\xE1pida e viva",
      "adv.l.steel": "Estralho de a\xE7o ou tit\xE2nio (pelo menos 7 kg) obrigat\xF3rio",
      "adv.l.fluoroZ": "Estralho de fluorocarbono 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Estralho de fluorocarbono 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m de fundo ao alcance do lan\xE7amento: mais pesado para chegar ao fundo.",
      "adv.r.wind": "Vento {w} km/h: mais pesado contra a deriva da linha.",
      "adv.r.calm": "Calmaria: mais leve, apresenta\xE7\xE3o mais natural.",
      "adv.r.dark": "Escurid\xE3o: uma silhueta escura v\xEA-se melhor.",
      "adv.r.lowlight": "Pouca luz ou \xE1gua turva: cores vivas destacam-se.",
      "adv.r.clear": "Claro e limpo: cores naturais assustam menos.",
      "q.leader": "Estralho",
      "q.colour": "Cor",
      "q.speed": "Recolha",
      "q.weight": "Peso",
      "sg.title": "Peixes do lago",
      "sg.lake": "Lago",
      "sg.where": "Onde?",
      "sg.how": "Como pescar",
      "sg.bait": "Amostras e montagem",
      "sg.best": "Melhor \xE9poca",
      "sg.rules": "Regra do lago de Zurique",
      "sg.catch": "Capturas dos pescadores 2024: lago de Zurique {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Fonte: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, relat\xF3rio anual 2024.",
      "sg.general": "As dicas baseiam-se na experi\xEAncia geral de pesca (regras pr\xE1ticas), sem garantia.",
      "sg.photo": "Foto: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Detalhes",
      "sg.egli.where": "Margens rochosas, estacas de pont\xF5es e bordas de algas junto \xE0 margem; mais fundo no inverno (10\u201330 m).",
      "sg.egli.how": "Jig pequeno, drop shot ou colher pequena junto ao fundo com saltos curtos.",
      "sg.egli.bait": "Shad ou minhoca de 5\u20137 cm; 5\u201314 g; estralho de fluorocarbono 0,20\u20130,25 mm.",
      "sg.egli.best": "Outono (setembro\u2013novembro), amanhecer e anoitecer.",
      "sg.zander.where": "Quebras fundas e estruturas no fundo, 10\u201325 m de dia; mais acima ao anoitecer e de noite.",
      "sg.zander.how": "Jig pesado, recolha em degraus pelo fundo; os toques v\xEAm geralmente na descida.",
      "sg.zander.bait": "Shad de 10\u201312 cm, cabe\xE7a de 14\u201328 g; estralho de fluorocarbono 0,28\u20130,30 mm.",
      "sg.zander.best": "Outono; amanhecer, anoitecer e dias nublados e ventosos.",
      "sg.hecht.where": "Bordas de algas e cani\xE7ais, pont\xF5es, transi\xE7\xF5es de \xE1gua baixa para funda.",
      "sg.hecht.how": "Colheres rotativas, ondulantes, jerkbaits ou shads grandes com velocidade vari\xE1vel.",
      "sg.hecht.bait": "Amostras de 10\u201320 cm, 15\u201340 g; estralho de a\xE7o ou tit\xE2nio obrigat\xF3rio.",
      "sg.hecht.best": "Outono e in\xEDcio do inverno; todo o dia, sobretudo com c\xE9u encoberto.",
      "sg.forelle.where": "\xC1gua aberta junto a cardumes de peixe-pasto, em camadas frescas e fundas; perto da superf\xEDcie na primavera.",
      "sg.forelle.how": "Lan\xE7amentos longos da margem com colheres ou amostras; apanha-se sobretudo ao corrico de barco.",
      "sg.forelle.bait": "Colheres de 10\u201325 g, amostras finas; estralho de fluorocarbono 0,25\u20130,30 mm.",
      "sg.forelle.best": "Primavera (fora do defeso); dias frescos e nublados.",
      "sg.felchen.where": "\xC1gua aberta, 5\u201340 m conforme a \xE9poca; por vezes \xE0 superf\xEDcie a comer insetos.",
      "sg.felchen.how": "Sobretudo pesca vertical de barco com a \xABHegene\xBB (linha de ninfas); dif\xEDcil da margem.",
      "sg.felchen.bait": "Ninfas pequenas, linha fina 0,12\u20130,16 mm, ponteira sens\xEDvel.",
      "sg.felchen.best": "Primavera e ver\xE3o; dias calmos sem vento.",
      "sg.seesaibling.where": "\xC1gua fria e funda, normalmente abaixo de 20 m.",
      "sg.seesaibling.how": "Pesca vertical funda ou corrico; raramente da margem.",
      "sg.seesaibling.bait": "Colher pequena, pilker ou ninfa; material fino.",
      "sg.seesaibling.best": "Fim do inverno e primavera (fora do defeso).",
      "sg.aesche.where": "\xC1guas correntes, limpas e frias; rara no lago.",
      "sg.aesche.how": "Protegido todo o ano no lago de Zurique \u2014 devolva logo e com cuidado.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Adicionar aos favoritos",
      "fav.remove": "Remover dos favoritos",
      "fav.title": "Favoritos",
      "fav.here": "Est\xE1 aqui",
      "m.nearYou": "Local guardado mais pr\xF3ximo: {name} ({d} m)",
      "m.follow": "Seguir a minha localiza\xE7\xE3o",
      "tab.guide": "Guia de peixes",
      "fi.tabHours": "Dia a dia",
      "leg.unknown": "Nenhuma regra indicada para este lago",
      "leg.lakeNone": "Este local n\xE3o est\xE1 num lago suportado.",
      "leg.noteLake": "Regras de {lake} ({stand}). Outros lagos t\xEAm regras diferentes.",
      "leg.limitNA": "limite di\xE1rio n\xE3o indicado no documento",
      "sp.Tr\xFCsche": "Lota",
      "sp.Rotauge": "Ruivaco (Rotauge)",
      "sp.Rotfeder": "Escard\xEDnio",
      "sp.Brachsmen": "Brema",
      "sp.Schleie": "Tenca",
      "sp.Karpfen": "Carpa",
      "sp.Alet": "Escalo (Alet)",
      "sp.Hasel": "Leucisco",
      "sp.Laube": "Alburno",
      "sp.Kaulbarsch": "Acerina",
      "sp.Wels": "Siluro",
      "sp.Barbe": "Barbo",
      "sp.Sonnenbarsch": "Perca-sol",
      "sg.truesche.where": "Fundo fundo e frio; mais perto da margem no inverno.",
      "sg.truesche.how": "Pesca ao fundo de noite com minhoca ou tira de peixe.",
      "sg.truesche.best": "Inverno (dezembro\u2013fevereiro), de noite.",
      "sg.rotauge.where": "Cardumes junto \xE0 margem, ao longo das algas e dos pont\xF5es.",
      "sg.rotauge.how": "Boia com anzol pequeno, larva, p\xE3o ou milho.",
      "sg.rotauge.best": "Primavera e outono, todo o dia.",
      "sg.rotfeder.where": "Zonas de margem baixas, com algas e ao sol, perto da superf\xEDcie.",
      "sg.rotfeder.how": "Boia leve, p\xE3o ou larva \xE0 superf\xEDcie.",
      "sg.rotfeder.best": "Ver\xE3o, dias quentes e calmos.",
      "sg.brachsmen.where": "Plan\xEDcies mais fundas com fundo mole.",
      "sg.brachsmen.how": "Feeder ou pesca ao fundo com engodo; minhoca, larva, milho.",
      "sg.brachsmen.best": "Fim do ver\xE3o e outono, ao fim do dia e de noite.",
      "sg.schleie.where": "Cani\xE7ais e algas, zonas baixas e lodosas.",
      "sg.schleie.how": "Boia acertada logo acima do fundo; minhoca ou milho.",
      "sg.schleie.best": "In\xEDcio do ver\xE3o, muito cedo de manh\xE3.",
      "sg.karpfen.where": "Ba\xEDas baixas que aquecem e bordas de algas.",
      "sg.karpfen.how": "Pesca ao fundo (hair rig), milho ou boilie; paci\xEAncia.",
      "sg.karpfen.best": "Maio\u2013setembro, noites quentes.",
      "sg.alet.where": "Estruturas de margem, pont\xF5es e fozes de ribeiros.",
      "sg.alet.how": "Boia com p\xE3o ou colher rotativa pequena.",
      "sg.alet.best": "Da primavera ao outono.",
      "sg.hasel.where": "Perto da margem em \xE1gua corrente ou agitada.",
      "sg.hasel.how": "Boia fina, larva.",
      "sg.hasel.best": "Primavera e outono.",
      "sg.laube.where": "Grandes cardumes \xE0 superf\xEDcie, \xE0 volta dos pont\xF5es.",
      "sg.laube.how": "Boia muito leve, anzol min\xFAsculo, larva; tamb\xE9m se apanha como isco vivo.",
      "sg.laube.best": "Ver\xE3o, todo o dia.",
      "sg.kaulbarsch.where": "Fundo, pedras e estacas de pont\xF5es; junto com a perca.",
      "sg.kaulbarsch.how": "Drop shot pequeno ou minhoca debaixo da boia.",
      "sg.kaulbarsch.best": "Todo o ano, sobretudo no outono.",
      "sg.wels.where": "Po\xE7os fundos, portos e \xE0 volta de estruturas.",
      "sg.wels.how": "Material pesado; peixe-isco morto ou isco grande de fundo; linha forte.",
      "sg.wels.best": "Noites de ver\xE3o.",
      "sg.barbe.where": "Corrente sobre cascalho; sobretudo nas fozes (Obersee).",
      "sg.barbe.how": "Pesca ao fundo; minhoca ou queijo.",
      "sg.barbe.best": "Ver\xE3o, ao fim do dia.",
      "sg.sonnenbarsch.where": "Margem baixa, quente e com algas.",
      "sg.sonnenbarsch.how": "Boia pequena e minhoca.",
      "sg.sonnenbarsch.best": "Ver\xE3o.",
      "sg.present": "Esp\xE9cies registadas neste lago",
      "sg.minor": "Outras esp\xE9cies registadas de pouco interesse para pescadores: {list}",
      "sg.noRule": "Sem regra espec\xEDfica para esta esp\xE9cie nesta fonte",
      "sg.rigs": "Montagens adequadas",
      "sg.fish": "Peixes",
      "sg.tackle": "Montagens",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Shad de vinil numa cabe\xE7a chumbada, trabalhado aos saltos no fundo.",
      "rig.jig.use": "5\u201328 g; shad pequeno para perca, grande para l\xFAcio-perca/l\xFAcio.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Chumbo na ponta, anzol 20\u201360 cm acima; a amostra treme logo acima do fundo.",
      "rig.dropshot.use": "Chumbo de 7\u201320 g, amostra mole de 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Chumbo corredi\xE7o, conta e destorcedor; um estralho comprido deixa a amostra livre.",
      "rig.carolina.use": "10\u201325 g, estralho de 60\u2013100 cm; bom com vento fresco.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Chumbo bala mesmo \xE0 frente da amostra, ponta do anzol escondida no vinil; anti-pris\xE3o.",
      "rig.texas.use": "7\u201314 g; entre pedras e algas.",
      "rig.spinner.name": "Colher rotativa / ondulante",
      "rig.spinner.what": "Amostra met\xE1lica rotativa ou ondulante; atrai com vibra\xE7\xE3o e reflexos.",
      "rig.spinner.use": "5\u201330 g; recolha constante ou com pausas.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Imita\xE7\xE3o de peixe r\xEDgida, flutuante ou afundante; a palheta define a profundidade.",
      "rig.wobbler.use": "7\u201315 cm; estralho de a\xE7o para o l\xFAcio.",
      "rig.pose.name": "Boia",
      "rig.pose.what": "A boia mant\xE9m o isco \xE0 profundidade escolhida e mostra o toque.",
      "rig.pose.use": "Linha fina, anzol pequeno; larva, minhoca, p\xE3o, milho.",
      "rig.grund.name": "Fundo / feeder",
      "rig.grund.what": "Um chumbo ou alimentador fica no fundo e o isco espera ali.",
      "rig.grund.use": "Brema, carpa, lota, barbo; com engodo.",
      "rig.hegene.name": "Hegene (linha de ninfas)",
      "rig.hegene.what": "V\xE1rias ninfas pequenas numa linha, trabalhadas devagar na vertical.",
      "rig.hegene.use": "Cor\xE9gono e salvelino; sobretudo de barco.",
      "rig.koederfisch.name": "Peixe-isco morto",
      "rig.koederfisch.what": "Peixe-isco morto com boia ou ao fundo; para predadores.",
      "rig.koederfisch.use": "L\xFAcio, l\xFAcio-perca, siluro; estralho de a\xE7o (l\xFAcio).",
      "tg.label": "Peixe-alvo",
      "tg.all": "Todos",
      "why.title": "Porqu\xEA?",
      "why.best": "Melhor hora para {species} \xE0s {time}: ",
      "why.minus": "Contra: ",
      "pot.go": "Ir para este local",
      "pot.calc": "A calcular\u2026",
      "rng.wind": "bom 0\u201315",
      "rng.gust": "bom < 30",
      "rng.rain": "bom < 0,5 mm/h",
      "rng.water": "bom {lo}\u2013{hi} \xB0C",
      "jr.quick": "Registo r\xE1pido",
      "jr.quickHint": "Toque numa esp\xE9cie \u2014 hora, local e tempo s\xE3o guardados automaticamente.",
      "jr.edit": "Editar",
      "jr.save": "Guardar altera\xE7\xF5es",
      "jr.added": "{species} guardado.",
      "jr.details": "Adicionar detalhes",
      "jr.rod": "Cana",
      "jr.rodNone": "N\xE3o escolhida",
      "jr.myRods": "O meu material",
      "jr.rodAdd": "Adicionar material",
      "jr.rodName": "Nome (p. ex. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Opcional: adicione o seu material para ver que cana apanhou o qu\xEA.",
      "jr.photoRemove": "Remover foto",
      "jr.empty": "Ainda n\xE3o h\xE1 registos. Toque numa esp\xE9cie acima para registar o primeiro peixe.",
      "jr.byRod": "Por cana",
      "hl.ok": "Verifica\xE7\xE3o de dados: as {n} verifica\xE7\xF5es passaram",
      "hl.warn": "Verifica\xE7\xE3o de dados: {n} aviso(s) \u2014 use os valores afetados com cuidado",
      "hl.what": "Sempre que chegam dados, os valores s\xE3o verificados quanto a intervalos plaus\xEDveis, atualidade e concord\xE2ncia entre previs\xE3o e medi\xE7\xE3o; valores inv\xE1lidos s\xE3o descartados. O servidor faz a mesma verifica\xE7\xE3o de hora a hora.",
      "hl.device": "Verifica\xE7\xF5es neste dispositivo",
      "hl.server": "Verifica\xE7\xE3o do servidor",
      "hl.serverNA": "Ainda n\xE3o h\xE1 verifica\xE7\xE3o do servidor.",
      "hl.title": "Verifica\xE7\xE3o de dados",
      "fd.gustFeel": "Rajadas de {v} km/h \u2014 a linha faz barriga, os toques sentem-se mal.",
      "fd.waves.high": "Ondas estimadas ~{cm} cm ({km} km de \xE1gua livre) \u2014 dif\xEDcil da margem com material leve.",
      "fd.onshoreNeutral": "Vento para a margem; a vantagem desaparece quando as ondas crescem.",
      "jr.blank": "Hoje sem peixe",
      "jr.blankHours": "Quantas horas?",
      "jr.blankSaved": "Sa\xEDda sem peixe guardada ({h} h).",
      "jr.blankWhy": "Registe tamb\xE9m os dias sem peixe: a app aprende que condi\xE7\xF5es n\xE3o funcionaram.",
      "jr.official": "Este di\xE1rio fica s\xF3 neste dispositivo e n\xE3o substitui a estat\xEDstica oficial de capturas do cant\xE3o. Se o cant\xE3o exigir a declara\xE7\xE3o das capturas, fa\xE7a-a tamb\xE9m pela via oficial.",
      "jr.officialApp": "App oficial do cant\xE3o",
      "jr.noFish": "Sem peixe",
      "jr.hours": "{h} h",
      "m.layerOsm": "Pont\xF5es e pesqueiros (OSM)",
      "m.osmFishing": "Pesqueiro (OSM)",
      "m.osmPier": "Pont\xE3o (OSM)",
      "m.outsideCH": "Este ponto parece estar fora da Su\xED\xE7a.",
      "m.autoName": "Margem de {lake}",
      "m.geoDenied": "Acesso \xE0 localiza\xE7\xE3o recusado. iPhone: Defini\xE7\xF5es \u203A Privacidade \u203A Servi\xE7os de localiza\xE7\xE3o \u203A Safari \u203A \xABDurante a utiliza\xE7\xE3o\xBB.",
      "m.searchPh": "Procurar local ou lago (p. ex. Spiez, Thunersee)",
      "m.noResult": "Sem resultados.",
      "m.canton": "Cant\xE3o {c}",
      "m.depthHere": "profundidade (swissBATHY3D)",
      "m.noDepthHere": "sem medi\xE7\xE3o aqui (terra ou menos de 5 m)",
      "m.onWater": "Este ponto est\xE1 no lago, a {m} m da margem. Ao guardar, \xE9 movido para a margem mais pr\xF3xima.",
      "m.addedSnapped": "Adicionado e selecionado. Ponto movido para a margem mais pr\xF3xima ({m} m).",
      "m.noDepthShort": "sem mapa de profundidade",
      "m.resolving": "A verificar as fontes de dados deste ponto\u2026",
      "m.notLake": "Este ponto n\xE3o est\xE1 a menos de 600 m de um lago. A previs\xE3o do tempo funciona; \xE1gua, profundidade e regras n\xE3o est\xE3o dispon\xEDveis aqui (rios ainda n\xE3o suportados).",
      "m.hintCH": "Toque no mapa, procure um local ou use a sua localiza\xE7\xE3o. Pode guardar locais em qualquer parte da Su\xED\xE7a; cada local mostra que dados est\xE3o dispon\xEDveis.",
      "m.aboutCH": "Contornos dos lagos: FOEN/swisstopo VECTOR25. Profundidade: swisstopo swissBATHY3D (22 lagos medidos, s\xF3 abaixo de ~5 m). Temperatura da \xE1gua: Eawag Alplakes (modelo 3D ou 1D). N\xEDvel: FOEN. Vento medido: esta\xE7\xE3o MeteoSwiss mais pr\xF3xima.",
      "m.osmNote": "Os pontos laranja s\xE3o dados da comunidade OpenStreetMap (pont\xF5es, pesqueiros). Acesso e licen\xE7a de pesca n\xE3o verificados \u2014 confirme no local.",
      "rg.lake": "Lago",
      "rg.max": "profundidade m\xE1x. {m} m",
      "rg.noLake": "Nenhum lago perto",
      "rg.forecast": "Previs\xE3o do tempo",
      "rg.forecastV": "MeteoSwiss ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Vento medido",
      "rg.windV": "Esta\xE7\xE3o {name} \xB7 {km} km",
      "rg.windNone": "Nenhuma esta\xE7\xE3o a menos de 30 km \u2014 s\xF3 previs\xE3o",
      "rg.water": "Temperatura da \xE1gua",
      "rg.water3d": "Modelo 3D da Eawag (para este ponto)",
      "rg.water1d": "Modelo 1D da Eawag (m\xE9dia do lago)",
      "rg.waterNone": "Nenhum modelo para este lago",
      "rg.level": "N\xEDvel da \xE1gua",
      "rg.levelV": "Medi\xE7\xE3o FOEN \xB7 {name}",
      "rg.levelNominal": "N\xE3o medido \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Mapa de profundidade",
      "rg.depthYes": "swissBATHY3D dispon\xEDvel",
      "rg.depthNo": "Sem profundidade medida para este ponto",
      "rg.shore": "Orienta\xE7\xE3o da margem",
      "rg.shoreV": "virada para o lago a {deg}\xB0 (pelo contorno)",
      "rg.rules": "Regras de pesca",
      "rg.rulesYes": "Verificadas na fonte ({stand})",
      "rg.rulesNo": "Ainda n\xE3o verificadas na app \u2014 siga as regras cantonais",
      "bs.title": "Melhores pesqueiros de margem neste lago",
      "bs.pier": "Pont\xE3o",
      "bs.shore": "Margem de {lake}",
      "bs.shoreShort": "Margem",
      "bs.depth": "{d} m ao alcance do lan\xE7amento",
      "bs.faces": "virada a {dir}",
      "bs.none": "N\xE3o foi poss\xEDvel calcular um pesqueiro de margem adequado para esta hora.",
      "bs.note": "Calculado para a hora escolhida: orienta\xE7\xE3o da margem e percurso do vento sobre o lago (ondas) pelo contorno, profundidade swissBATHY3D quando existe, previs\xE3o do tempo. Os pont\xF5es v\xEAm do OpenStreetMap. Acesso, terrenos privados, \xE1reas protegidas e licen\xE7a para pescar dos pont\xF5es n\xE3o verificados \u2014 confirme no local.",
      "cp.0": "norte",
      "cp.1": "nordeste",
      "cp.2": "leste",
      "cp.3": "sudeste",
      "cp.4": "sul",
      "cp.5": "sudoeste",
      "cp.6": "oeste",
      "cp.7": "noroeste",
      "lr.conflict": "Fontes contradit\xF3rias",
      "lr.closedNow": "Em defeso agora",
      "lr.noMin": "sem tamanho m\xEDnimo",
      "lr.noClosed": "sem defeso",
      "lr.perDay": "{n} por dia",
      "lr.noLimit": "sem limite di\xE1rio",
      "lr.source": "Fonte oficial",
      "lr.notes": "Notas da fonte (texto original)",
      "lr.notesHint": "Cita\xE7\xF5es do texto oficial e notas de pesquisa; em parte em alem\xE3o/ingl\xEAs, sem tradu\xE7\xE3o.",
      "lr.hAny": "Sem limite de hor\xE1rio na fonte",
      "lr.hWindow": "Permitido {s1}\u2013{s2} na hora de ver\xE3o \xB7 {w1}\u2013{w2} na hora de inverno",
      "lr.hSun": "De {b} min antes do nascer a {a} min depois do p\xF4r do sol",
      "lr.hSun0": "Do nascer ao p\xF4r do sol",
      "lr.hBan": "{f}\u2013{to}: proibido {a}\u2013{b}",
      "lr.hBanAll": "Todo o ano: proibido {a}\u2013{b}",
      "lr.hours": "Hor\xE1rio",
      "lr.hoursNA": "Nenhuma regra de hor\xE1rio encontrada para este lago na fonte.",
      "lr.hoursApp": "a app marca estas horas como \xABn\xE3o permitido\xBB",
      "lr.free": "Margem sem licen\xE7a",
      "lr.freeYes": "Livre (com condi\xE7\xF5es)",
      "lr.freeNo": "Licen\xE7a obrigat\xF3ria",
      "lr.freeNA": "N\xE3o verificado",
      "lr.patent": "Licen\xE7a",
      "lr.buy": "P\xE1gina oficial de venda",
      "lr.sanaYes": "Obrigat\xF3rio",
      "lr.sanaNo": "N\xE3o obrigat\xF3rio",
      "lr.sanaNA": "Depende da licen\xE7a / n\xE3o verificado",
      "lr.gear": "Regras de material",
      "lr.open": "Pontos em aberto ({n})",
      "lr.sources": "Fontes ({n})",
      "lr.disclaimer": "Valores tirados de textos oficiais e mostrados com a fonte (pesquisa de 04.11.2026). Vale sempre o texto em vigor do cant\xE3o; zonas protegidas e interditas (mapas) n\xE3o est\xE3o inclu\xEDdas aqui.",
      "lr.notInApp": "As regras de {lake} ainda n\xE3o est\xE3o verificadas na app. Leia a p\xE1gina de pesca do cant\xE3o antes de pescar.",
      "lr.noLakeHere": "O local escolhido n\xE3o est\xE1 num lago.",
      "lr.federal": "Base federal (toda a Su\xED\xE7a)",
      "lr.federalText": "VBGF: a enguia (Aal) e a Nase n\xE3o podem ser capturadas. Certificado de compet\xEAncia SaNa obrigat\xF3rio para licen\xE7as anuais. Peixe-isco vivo s\xF3 onde o cant\xE3o permite; anz\xF3is com barbela s\xF3 para titulares de SaNa e s\xF3 onde o cant\xE3o permite. Tamanhos m\xEDnimos: truta 35 cm (lagos grandes abaixo de 800 m, nos outros 22), salvelino 22, cor\xE9gono 25, peixe-sombra 28 cm \u2014 os cant\xF5es podem ser mais rigorosos.",
      "leg.lakeNoneCH": "Sem regras verificadas na app para este local \u2014 siga as regras cantonais.",
      "sg.presentSrc": "Esp\xE9cies registadas neste lago ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Lista de esp\xE9cies deste lago n\xE3o verificada. S\xE3o mostradas as esp\xE9cies referidas nas regras cantonais \u2014 isso n\xE3o significa que existam no lago.",
      "sg.notCaught": "n\xE3o capturado no levantamento",
      "sg.rulesFrom": "Regras: {lake} ({stand}). Detalhes e fontes: {path}.",
      "w.title": "Sabe quando o peixe pica.",
      "w.lead": "Avalia\xE7\xE3o hora a hora para a sua margem na Su\xED\xE7a \u2014 dados oficiais, com fontes.",
      "w.b1": "Per\xEDodos: vento, rajadas, ondas, chuva, luz e press\xE3o avaliados em conjunto",
      "w.b2": "Medi\xE7\xF5es: esta\xE7\xE3o MeteoSwiss mais pr\xF3xima, n\xEDvel FOEN, temperatura da \xE1gua Eawag",
      "w.b3": "Mapa de profundidade (swissBATHY3D) e os melhores pesqueiros de margem do lago",
      "w.b4": "Regras com fonte oficial para 36 lagos; o que n\xE3o est\xE1 verificado \xE9 claramente assinalado",
      "w.gps": "Usar a minha localiza\xE7\xE3o",
      "w.map": "Escolher no mapa ou por nome",
      "w.skip": "Continuar com o local de exemplo (Au, lago de Zurique)",
      "w.noLakeNear": "Nenhum lago a menos de 600 m. Escolha uma margem no mapa.",
      "w.honest": "A pontua\xE7\xE3o de toque \xE9 uma estimativa, n\xE3o uma garantia. Valem sempre as regras em vigor do cant\xE3o.",
      "d.noteNoLake": "Este ponto n\xE3o est\xE1 na margem de um lago: s\xF3 vale a previs\xE3o do tempo.",
      "d.noteNoRules": "{lake}: regras e lista de esp\xE9cies n\xE3o verificadas na app. A pontua\xE7\xE3o usa o tempo e a orienta\xE7\xE3o da margem; esp\xE9cies assumidas perca/l\xFAcio.",
      "d.noteNoSpecies": "{lake}: o texto oficial n\xE3o tem regras por esp\xE9cie e a lista de esp\xE9cies n\xE3o est\xE1 verificada. Pontua\xE7\xE3o calculada assumindo perca/l\xFAcio.",
      "d.noteSpecies": "A lista de esp\xE9cies deste lago n\xE3o se baseia num levantamento (esp\xE9cies das regras cantonais).",
      "d.dayOver": "Hoje j\xE1 n\xE3o h\xE1 horas permitidas",
      "d.dayClosed": "Nenhuma hora permitida neste dia",
      "dayT.window": "Um curto per\xEDodo bom",
      "rng.rainMax": "m\xE1x. {max} mm/h",
      "lr.oldText": "Nota: o texto oficial mais recente encontrado \xE9 de {stand} (antes de 2024). Pode existir uma vers\xE3o mais nova \u2014 confirme junto do cant\xE3o.",
      "set.theme": "Tema de cores",
      "th.alpine": "Manh\xE3 alpina",
      "th.lagoon": "Lagoa",
      "th.sunset": "P\xF4r do sol",
      "th.glacier": "Glaciar",
      "th.classic": "Cl\xE1ssico",
      "set.title": "Defini\xE7\xF5es",
      "nav.go": "Dire\xE7\xF5es",
      "tr.title": "Press\xE3o e vento \xB7 3 dias",
      "tr.hint": "Toque ou deslize no gr\xE1fico para ver os valores.",
      "set.lang": "Idioma",
      "rules.protected": "Protegido",
      "t.length": "Comprimento",
      "t.cast": "A\xE7\xE3o",
      "t.suits": "Adequada para: {list}",
      "t.note": "N\xE3o ultrapasse a a\xE7\xE3o m\xE1xima; use sempre estralho de a\xE7o para o l\xFAcio.",
      "v.title": "Verifica\xE7\xE3o da previs\xE3o (face \xE0 medi\xE7\xE3o de W\xE4denswil)",
      "v.loading": "A carregar\u2026",
      "v.err": "Dados de verifica\xE7\xE3o indispon\xEDveis: {e}",
      "v.empty": "Ainda n\xE3o h\xE1 dados suficientes ({s} previs\xF5es, {o} medi\xE7\xF5es). Os dados s\xE3o recolhidos de hora a hora.",
      "v.model": "Modelo",
      "v.lead": "Anteced\xEAncia",
      "v.mae": "Erro m\xE9dio",
      "v.bias": "Vi\xE9s",
      "v.dir": "Erro de dire\xE7\xE3o",
      "v.note": "Erro = previs\xE3o \u2212 medi\xE7\xE3o (km/h). O erro de dire\xE7\xE3o \xE9 circular; horas abaixo de 3,6 km/h exclu\xEDdas. A esta\xE7\xE3o em terra n\xE3o representa exatamente o porto.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Fontes de dados",
      "s.labels": "Cada valor indica a sua origem: Medido \xB7 Previs\xE3o \xB7 Modelo \xB7 Calculado \xB7 Regra pr\xE1tica \xB7 Hist\xF3rico \xB7 Sem dados. Dados em falta nunca s\xE3o inventados.",
      "s.version": "Vers\xE3o {v} \xB7 build {d}",
      "moon.0": "Lua nova",
      "moon.1": "Lua crescente",
      "moon.2": "Quarto crescente",
      "moon.3": "Crescente gibosa",
      "moon.4": "Lua cheia",
      "moon.5": "Minguante gibosa",
      "moon.6": "Quarto minguante",
      "moon.7": "Lua minguante",
      "rod.bigl": "Carbono Toray 40T \xB7 carreto 2000, trav\xE3o 6 kg, 5+1 rolamentos \xB7 multifilamento 8 fios 0,14 mm",
      "rod.wxm": "Carbono 30T + 24T, a\xE7\xE3o moderate fast \xB7 10 passadores Seaguide \xB7 carreto 4000, trav\xE3o 9 kg, 5,2:1",
      "rod.biglFor": "Jig para perca, drop shot, Carolina, Texas, jig leve para l\xFAcio-perca",
      "rod.wxmFor": "Jigs pesados, l\xFAcio-perca, amostras para l\xFAcio (com estralho de a\xE7o)",
      "ta.title": "Alvo: {species}",
      "ta.compare": "Que peixe procurar hoje?",
      "ta.compareNote": "Toque \u2192 an\xE1lise detalhada desse peixe. A pontua\xE7\xE3o \xE9 uma regra pr\xE1tica.",
      "ta.noWindow": "nenhum per\xEDodo claramente bom",
      "ta.verdict": "Avalia\xE7\xE3o",
      "ta.peak": "melhor \xE0s {time} ({s})",
      "ta.when": "Horas boas",
      "ta.depth": "Profundidade",
      "ta.depthV": "nesta \xE9poca normalmente {a}\u2013{b} m de dia, {c}\u2013{d} m ao amanhecer/anoitecer",
      "ta.reachOk": "aqui alcan\xE7am-se ~{d} m ao lan\xE7amento",
      "ta.reachNo": "aqui s\xF3 ~{d} m ao lan\xE7amento \u2014 escolha uma margem/um pont\xE3o mais fundo",
      "ta.reachNA": "profundidade deste ponto n\xE3o medida",
      "ta.waterIn": "no intervalo preferido ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "abaixo do intervalo preferido ({lo}\u2013{hi} \xB0C) \u2014 recolha devagar",
      "ta.waterWarm": "acima do intervalo preferido ({lo}\u2013{hi} \xB0C) \u2014 pesque mais fundo",
      "ta.legal": "Regra",
      "ta.note": "Os intervalos de profundidade e temperatura s\xE3o experi\xEAncia geral de pesca (regra pr\xE1tica), n\xE3o medidos para este lago.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "Shad 5\u20137 cm, cabe\xE7a de jig 5\u201312 g, anzol #2\u20131/0",
      "techR.e-jig": "Deixe tocar o fundo, 1\u20132 saltos curtos, de volta ao fundo; a maioria dos toques vem na queda.",
      "techW.e-jig": "O m\xE9todo para todo o ano; pedras, degraus e taludes.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Chumbo 7\u201314 g em baixo, anzol #4\u2013#1 20\u201350 cm acima, amostra fina 5\u20138 cm",
      "techR.e-dropshot": "Chumbo no fundo; fa\xE7a vibrar a amostra no lugar, arraste alguns cm, pausas longas.",
      "techW.e-dropshot": "\xC1gua fria e pontos fundos e calmos; dos melhores para a perca no inverno.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "Chumbo corredi\xE7o 10\u201320 g + conta + destorcedor, baixada de fluorcarbono 60\u2013100 cm, amostra 5\u20137 cm",
      "techR.e-carolina": "Arraste devagar pelo fundo com pausas; a amostra flutua atr\xE1s do chumbo.",
      "techW.e-carolina": "Com vento e para procurar em fundos planos amplos.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "Chumbo bala 7\u201314 g, anzol offset escondido na amostra (anti-enrocamento)",
      "techR.e-texas": "Saltos curtos entre pedras e algas, por cima dos obst\xE1culos.",
      "techW.e-texas": "Ver\xE3o e outono, zonas baixas com algas e pedras.",
      "tech.e-spinner": "Colher rotativa / pequena ondulante",
      "techS.e-spinner": "Rotativa tamanho 1\u20133 ou ondulante 5\u201312 g",
      "techR.e-spinner": "Recolha regular com mudan\xE7as de ritmo; a p\xE1 tem de rodar.",
      "techW.e-spinner": "Perca ativa em \xE1gua morna; margem baixa, manh\xE3 e fim de tarde.",
      "tech.e-crank": "Pequeno crankbait",
      "techS.e-crank": "Crankbait 4\u20137 cm de mergulho baixo ou m\xE9dio",
      "techR.e-crank": "Recolha regular, toque nas pedras, pausas curtas.",
      "techW.e-crank": "\xC1gua morna, zonas baixas e margens.",
      "tech.e-pose": "Boia + minhoca",
      "techS.e-pose": "Boia fina (peso de lan\xE7amento 7\u201312 g), anzol #8\u2013#12, minhoca ou larvas logo acima do fundo",
      "techR.e-pose": "Deixe o isco parado; quando a boia afundar, espere alguns segundos e ferre.",
      "techW.e-pose": "Isco natural; funciona tamb\xE9m com \xE1gua fria e tempo calmo.",
      "tech.z-jig": "Jig (lucioperca)",
      "techS.z-jig": "Shad 10\u201312 cm, cabe\xE7a de jig 14\u201328 g",
      "techR.z-jig": "Passo a passo com contacto no fundo: 2 voltas de carreto, deixe cair; os toques v\xEAm na queda.",
      "techW.z-jig": "Taludes fundos, fim de tarde e noite; melhor \xE9poca o outono.",
      "tech.z-dropshot": "Drop shot (lucioperca)",
      "techS.z-dropshot": "Chumbo 10\u201320 g, anzol #1\u20132/0, amostra fina 7\u201310 cm, baixada 30\u201360 cm",
      "techR.z-dropshot": "Trabalhe muito devagar no lugar, pausas longas.",
      "techW.z-dropshot": "\xC1gua fria, lucioperca fundo durante o dia.",
      "tech.z-wobbler": "Minnow fino (noite)",
      "techS.z-wobbler": "Minnow fino 9\u201313 cm de mergulho baixo",
      "techR.z-wobbler": "Recolha muito lenta e regular ao longo da margem baixa.",
      "techW.z-wobbler": "\xC0 noite e ao anoitecer o lucioperca sobe para o baixo; \xE9poca morna.",
      "tech.z-deadbait": "Peixe morto (fundo)",
      "techS.z-deadbait": "Peixe isco morto, chumbo corredi\xE7o 15\u201330 g, baixada de fluorcarbono, anzol #1\u20132/0",
      "techR.z-deadbait": "Deixe no fundo com a linha solta; no toque, d\xEA alguns segundos.",
      "techW.z-deadbait": "Fim de tarde e noite, \xE1gua fria; as regras de peixe isco mudam de lago para lago.",
      "tech.h-shad": "Shad grande (l\xFAcio)",
      "techS.h-shad": "Shad 10\u201318 cm, cabe\xE7a de jig 15\u201330 g, baixada de a\xE7o",
      "techR.h-shad": "Com contacto no fundo ou ondulante a meia \xE1gua, com pausas.",
      "techW.h-shad": "Outono e inverno, taludes mais fundos.",
      "tech.h-spinner": "Rotativa / ondulante (l\xFAcio)",
      "techS.h-spinner": "Rotativa grande tamanho 4\u20135 ou ondulante 15\u201330 g, baixada de a\xE7o",
      "techR.h-spinner": "Regular ao longo da orla de algas, com alguns toques.",
      "techW.h-spinner": "\xC9poca morna, margem baixa com algas.",
      "tech.h-jerk": "Jerkbait / minnow",
      "techS.h-jerk": "Jerkbait ou minnow 10\u201315 cm, baixada de a\xE7o",
      "techR.h-jerk": "Pux\xF5es r\xEDtmicos e pausas; a maioria dos toques vem na pausa.",
      "techW.h-jerk": "Fim da primavera e outono, margens baixas.",
      "tech.h-deadbait": "Peixe morto (boia)",
      "techS.h-deadbait": "Peixe isco morto sob boia, baixada de a\xE7o, montagem com fateixas",
      "techR.h-deadbait": "Deixe na orla das algas; quando a boia correr, espere pouco e ferre.",
      "techW.h-deadbait": "\xC1gua fria e inverno; as regras de peixe isco mudam de lago para lago.",
      "tk.r.tooShallow": "S\xF3 ~{d} m ao alcance do lan\xE7amento: este m\xE9todo precisa de pelo menos {need} m.",
      "tk.r.deepShallowLure": "~{d} m de fundo: esta amostra de pouco mergulho s\xF3 funciona na orla.",
      "tk.r.deepGood": "~{d} m de profundidade ao alcance: bom para um m\xE9todo de fundo.",
      "tk.r.coldSlow": "\xC1gua {t} \xB0C: peixes lentos, a apresenta\xE7\xE3o lenta tem vantagem.",
      "tk.r.coldFast": "\xC1gua {t} \xB0C: as amostras r\xE1pidas rendem pouco em \xE1gua fria.",
      "tk.r.coolSlow": "\xC1gua {t} \xB0C: a apresenta\xE7\xE3o lenta \xE9 um pouco melhor.",
      "tk.r.coolFast": "\xC1gua {t} \xB0C: um pouco fria para amostras r\xE1pidas.",
      "tk.r.warmFast": "\xC1gua {t} \xB0C: peixes ativos, as amostras r\xE1pidas funcionam.",
      "tk.r.warmSlow": "\xC1gua {t} \xB0C: a apresenta\xE7\xE3o muito lenta \xE9 menos necess\xE1ria em \xE1gua morna.",
      "tk.r.noTemp": "Temperatura da \xE1gua desconhecida: n\xE3o avaliada.",
      "tk.r.windHard": "Vento {w} km/h: controlo da linha dif\xEDcil com este m\xE9todo.",
      "tk.r.windGood": "Vento {w} km/h: um m\xE9todo pesado de fundo aguenta bem o vento.",
      "tk.r.calmFinesse": "Calmo: ideal para uma apresenta\xE7\xE3o fina.",
      "tk.r.nightMethod": "Escuro: \xE9 um m\xE9todo noturno.",
      "tk.r.nightOnly": "De dia: este m\xE9todo funciona no escuro.",
      "tk.r.lightBad": "Fraco com esta luz: as amostras visuais pouco servem \xE0 noite.",
      "tk.r.lowLight": "Pouca luz: boa altura para amostras em movimento.",
      "tk.r.season": "M\xE9todo conhecido e eficaz nesta esta\xE7\xE3o.",
      "tk.r.baitRule": "Peixe isco: o vivo \xE9 proibido em muitos lagos e o morto tamb\xE9m \xE9 regulado; consulte as regras do lago.",
      "tk.alts": "Outros m\xE9todos adequados",
      "bd.all": "Ver as {n} conquistas",
      "cm.todayOne": "1 captura hoje",
      "cm.foryou": "Para ti",
      "cm.todayT": "Onde est\xE3o a picar?",
      "cm.todayN": "{n} capturas hoje",
      "cm.question": "Pergunta",
      "cm.answer": "Responder",
      "cm.reply": "Responder",
      "cm.replyingTo": "Resposta a {name}",
      "cm.kindCatch": "Captura",
      "cm.kindQ": "Perguntar a todos",
      "cm.qLabel": "A tua pergunta",
      "cm.qPh": "ex. O que resulta agora para a perca em {lake}?",
      "cm.qSend": "Perguntar",
      "cm.qShort": "Escreve a pergunta com mais detalhe (m\xEDn. 8 caracteres).",
      "cm.act.reply": "{name} respondeu-te:",
      "cm.act.mention": "{name} mencionou-te:",
      "cm.act.post": "{name} partilhou uma captura",
      "n.social": "Comunidade: Petri Heil, coment\xE1rios, seguidores (m\xE1x. 2 por dia)",
      "push.s.title": "Comunidade Bisszyt",
      "push.s.likes": "{n}\xD7 Petri Heil para a tua captura",
      "push.s.comments": "{n} coment\xE1rios novos",
      "push.s.follows": "{n} novos seguidores",
      "push.s.post1": "{name} partilhou uma captura",
      "push.s.posts": "{n} capturas novas de quem segues",
      "bd.title": "Conquistas ({n}/{all})",
      "bd.records": "Os teus recordes",
      "bd.patterns": "Os teus padr\xF5es",
      "bd.first": "Primeira captura",
      "bd.first.d": "Petri Heil \u2013 o in\xEDcio!",
      "bd.fish10": "10 peixes",
      "bd.fish10.d": "Dois d\xEDgitos.",
      "bd.fish50": "50 peixes",
      "bd.fish50.d": "Pescador de margem experiente.",
      "bd.species3": "3 esp\xE9cies",
      "bd.species3.d": "Vers\xE1til.",
      "bd.species5": "5 esp\xE9cies",
      "bd.species5.d": "Colecionador de esp\xE9cies.",
      "bd.days10": "10 dias de pesca",
      "bd.days10.d": "A persist\xEAncia compensa.",
      "bd.days30": "30 dias de pesca",
      "bd.days30.d": "O lago conhece-te.",
      "bd.early": "Madrugador",
      "bd.early.d": "Captura antes das 7.",
      "bd.late": "Pescador da noite",
      "bd.late.d": "Captura depois das 20.",
      "bd.bigEgli": "Perca 30 cm+",
      "bd.bigEgli.d": "Um exemplar!",
      "bd.bigHecht": "L\xFAcio 70 cm+",
      "bd.bigHecht.d": "Respeito!",
      "bd.bigZander": "L\xFAcio-perca 60 cm+",
      "bd.bigZander.d": "Mestre do olho de vidro.",
      "bd.honest": "Di\xE1rio honesto",
      "bd.honest.d": "5 dias sem captura registados \u2013 assim a app aprende mais.",
      "bd.photos": "Fot\xF3grafo",
      "bd.photos.d": "5 capturas com foto.",
      "bite.more": "Mais: porqu\xEA, alternativas, regras",
      "cm.postGone": "Esta publica\xE7\xE3o j\xE1 n\xE3o est\xE1 dispon\xEDvel.",
      "cm.blocked": "Bloqueado \u2013 deixas de ver esta pessoa.",
      "cm.activity": "Atividade",
      "cm.following": "A seguir",
      "cm.allFish": "Todos os peixes",
      "cm.top": "Capturas da semana",
      "cm.followEmpty": "Ainda vazio. Toca num perfil \u2192 \xABSeguir\xBB para ver aqui as capturas.",
      "cm.rulesT": "Regras da comunidade",
      "cm.rule1": "S\xF3 fotos tuas e capturas reais.",
      "cm.rule2": "Respeito: sem insultos, \xF3dio ou ass\xE9dio \u2013 toler\xE2ncia zero.",
      "cm.rule3": "Respeita defesos, tamanhos m\xEDnimos e a lei \u2013 nada de publica\xE7\xF5es com infra\xE7\xF5es.",
      "cm.rule4": "Sem publicidade, spam ou dados privados de outros.",
      "cm.rule5": "Denuncia em \xAB\xB7\xB7\xB7\xBB: revemos den\xFAncias em 24 horas e removemos conte\xFAdos e contas que violem as regras. Podes bloquear qualquer pessoa.",
      "cm.rulesOk": "Aceito",
      "cm.water": "\xC1gua",
      "cm.air": "Ar",
      "cm.wind": "Vento",
      "cm.linkCopied": "Link copiado",
      "cm.share": "Partilhar",
      "cm.block": "Bloquear",
      "cm.unblock": "Desbloquear",
      "cm.blockedInfo": "Bloqueaste esta pessoa.",
      "cm.offensive": "Sem insultos, por favor \u2013 o texto n\xE3o foi enviado.",
      "cm.catches": "capturas",
      "cm.followers": "seguidores",
      "cm.followingN": "a seguir",
      "cm.follow": "Seguir",
      "cm.unfollow": "A seguir \u2713",
      "cm.noActivity": "Nada ainda. Partilha uma captura \u2013 aqui ver\xE1s Petri Heil, coment\xE1rios e seguidores.",
      "cm.act.like": "{name} diz Petri Heil",
      "cm.act.comment": "{name} comentou:",
      "cm.act.follow": "{name} come\xE7ou a seguir-te",
      "cm.method": "M\xE9todo",
      "cm.condAdd": "Mostrar condi\xE7\xF5es",
      "set.support": "Ajuda e contacto",
      "set.supportB": "D\xFAvidas, erros ou um problema na comunidade? Escreve-nos.",
      "sp.Nase": "Nase",
      "sp.Aal": "Enguia",
      "sp.Regenbogenforelle": "Truta-arco-\xEDris",
      "am.title": "A minha pesca",
      "am.intro": "Para cada dica servir para ti: com ou sem licen\xE7a, os teus m\xE9todos, os teus peixes, as tuas canas.",
      "am.open": "Ajustar a minha pesca (licen\xE7a, m\xE9todos, canas)",
      "am.permitT": "Licen\xE7a",
      "am.permitQ": "No {lake} pesco:",
      "am.patent": "com licen\xE7a",
      "am.free": "sem licen\xE7a",
      "am.unknown": "n\xE3o sei",
      "am.withPatent": "com licen\xE7a",
      "am.withoutPatent": "sem licen\xE7a (pesca livre)",
      "am.onlyPatent": "No {lake} s\xF3 se pode pescar com licen\xE7a (sem pesca livre para adultos).",
      "am.freeUnclear": "Os textos oficiais n\xE3o deixam claro se se pode pescar sem licen\xE7a no {lake} (n\xE3o verificado). Por isso contamos com licen\xE7a.",
      "am.buy": "Comprar licen\xE7a para o {lake}",
      "am.f.rods": "no m\xE1ximo {n} cana",
      "am.f.barbless": "anzol simples sem barbela",
      "am.f.float": "boia fixa obrigat\xF3ria",
      "am.f.noLures": "sem amostras artificiais (sem vinil, jig, colher, amostra dura)",
      "am.f.luresUnverified": "amostras artificiais: n\xE3o reguladas no texto oficial (n\xE3o verificado) \u2013 sem licen\xE7a n\xE3o as recomendamos",
      "am.f.noBaitfish": "sem peixes isco",
      "am.f.flies": "moscas permitidas",
      "am.f.card": "\xE9 preciso o cart\xE3o gratuito de pesca livre",
      "am.freeRulesHere": "Sem licen\xE7a no {lake}:",
      "am.hidden": "Ocultos: {n}",
      "am.hiddenFree": "aqui n\xE3o permitido sem licen\xE7a",
      "am.hiddenUnverified": "n\xE3o verificado sem licen\xE7a",
      "am.noneFree": "Sem licen\xE7a n\xE3o fica no {lake} nenhum m\xE9todo seguramente permitido para o {species}.",
      "am.noneMethod": "Com os m\xE9todos escolhidos n\xE3o h\xE1 montagem adequada para o {species}.",
      "am.tryEgli": "Dica: a perca com isco natural (minhoca sob a boia) pesca-se sem licen\xE7a \u2013 escolhe perca como peixe-alvo em cima.",
      "am.yourRod": "Serve na tua cana: {rod}",
      "am.methodsT": "Com que pescas?",
      "am.m.natural": "Isco natural",
      "am.md.natural": "Minhoca, larva, massa \u2013 com boia ou ao fundo",
      "am.m.soft": "Vinil & jig",
      "am.md.soft": "Cabe\xE7a chumbada com vinil",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Amostras duras",
      "am.md.hard": "Colher, amostra, jerkbait",
      "am.m.deadbait": "Peixe isco",
      "am.md.deadbait": "peixe isco morto (onde permitido)",
      "am.targetsT": "Os teus peixes no {lake}",
      "am.noScore": "Para este peixe ainda n\xE3o calculamos a hora de picada; as regras aplicam-se na mesma.",
      "am.rodsT": "As minhas canas",
      "am.rodsB": "Com o peso de lan\xE7amento, o Bisszyt diz-te que cana levar hoje.",
      "am.from": "de g",
      "am.to": "a g",
      "am.private": "Tudo aqui fica no teu telem\xF3vel e ningu\xE9m o v\xEA.",
      "tech.e-grund": "Montagem de fundo + minhoca",
      "techS.e-grund": "Chumbo corredi\xE7o 10\u201325 g, estralho 50\u201380 cm, anzol simples n.\xBA 8\u201310, minhoca ou larva ao fundo",
      "techR.e-grund": "Espera com a linha ligeiramente tensa; em toques pequenos d\xE1 um pouco de linha e depois ferra.",
      "techW.e-grund": "Isco natural ao fundo; bom com vento e \xE1gua funda junto \xE0 margem.",
      "gate.tomorrow": "amanh\xE3",
      "w.start": "Vamos",
      "w.step": "Passo {n} de 3",
      "w.free": "Sem conta e sem cart\xE3o \u2013 experimenta.",
      "w.invited": "Convite ativo (c\xF3digo {code}): no teu primeiro pagamento recebes CHF 5 de cr\xE9dito para material.",
      "w.spotT": "Onde pescas?",
      "w.spotB": "Procuramos a margem mais pr\xF3xima e calculamos logo com os dados em direto de l\xE1.",
      "w.fishT": "O que pescas?",
      "w.fishB": "Mostramos-te primeiro hor\xE1rios e montagens para este peixe. Podes mudar quando quiseres.",
      "w.fishAll": "Tudo o que morder",
      "w.nameL": "Como te chamamos? (opcional)",
      "w.namePh": "Nome",
      "w.go": "Mostrar a minha hora de picada",
      "w.nameWhy": "S\xF3 o teu nome, para o Bisszyt te cumprimentar. Fica no teu telem\xF3vel.",
      "tour.hi": "Ol\xE1, {name}!",
      "tour.1t": "Esta \xE9 a tua pontua\xE7\xE3o de picada.",
      "tour.1b": "De 0 a 100: qu\xE3o bem picam hoje no teu s\xEDtio. Vento, press\xE3o, luz, temperatura da \xE1gua e defesos j\xE1 est\xE3o inclu\xEDdos.",
      "tour.2t": "As melhores horas",
      "tour.2b": "Verde significa: vai. Toca num dia ou numa hora para ver porqu\xEA.",
      "tour.3t": "O que vai na cana",
      "tour.3b": "A montagem certa para a temperatura da \xE1gua, o vento e o peixe \u2013 com peso, profundidade e ritmo. Acabou-se o adivinhar na margem.",
      "tour.4t": "Que profundidade tens \xE0 frente",
      "tour.4b": "O perfil de profundidade da margem para o lago: v\xEAs at\xE9 onde lan\xE7ar para chegar ao desn\xEDvel.",
      "tour.5t": "Capturas de toda a Su\xED\xE7a",
      "tour.5b": "Na comunidade v\xEAs o que os outros apanharam hoje \u2013 e mostras a tua captura.",
      "tour.6t": "Nunca mais percas a melhor hora",
      "tour.6b": "Avisamos-te na v\xE9spera de um bom dia e alertamos-te para tempestades \u2013 com o teu nome, sem publicidade.",
      "tour.home": "Dica: no Safari toca em Partilhar \u203A \xABAdicionar ao ecr\xE3 principal\xBB. Assim o Bisszyt abre como uma app e pode lembrar-te da melhor hora.",
      "tour.next": "Seguinte",
      "tour.skip": "Saltar",
      "tour.done": "Vamos",
      "tour.later": "Mais tarde",
      "tour.notif": "Sim, avisa-me",
      "tour.notifFail": "N\xE3o foi poss\xEDvel ativar as notifica\xE7\xF5es. Encontras-las nas defini\xE7\xF5es.",
      "trial.inviteT": "{name}, experimenta o Bisszyt {n} dias gr\xE1tis",
      "trial.inviteT0": "Experimenta o Bisszyt {n} dias gr\xE1tis",
      "trial.used": "Usaste o Bisszyt em {n} dias.",
      "trial.catches": "No teu di\xE1rio: {n}.",
      "trial.inviteB": "Hoje CHF 0. Depois a partir de {y} por m\xEAs (plano anual). Lembramos-te 2 dias antes do fim; cancelas com um toque.",
      "trial.preview": "Ainda {n} dias com tudo aberto \u2013 mesmo sem teste.",
      "trial.preview1": "Hoje ainda est\xE1 tudo aberto sem teste.",
      "trial.inviteBtn": "Ver o teste gr\xE1tis de {n} dias",
      "gate.kickerName": "Gr\xFCezi, {name}! Hoje no teu s\xEDtio:",
      "gate.keep": "Com o teste gr\xE1tis tudo continua sem interrup\xE7\xE3o.",
      "pro.terms": "O teste dura {n} dias; se cancelares antes, n\xE3o pagas nada. A subscri\xE7\xE3o renova-se automaticamente e pode ser cancelada a qualquer momento: no Bisszyt em Defini\xE7\xF5es \u203A Bisszyt Pro \u203A Gerir subscri\xE7\xE3o (se compraste na App Store ou no Google Play, l\xE1).",
      "push.stormTitleS": "{spot}: aviso de tempestade",
      "push.stormN": "{name}, aten\xE7\xE3o: {what} por volta das {hour}:00.",
      "push.dailyTitleS": "Amanh\xE3: {spot}",
      "push.dailyN": "{name}, amanh\xE3 o melhor por volta das {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, as notifica\xE7\xF5es funcionam \u2713",
      "mail.subject": "O teu link de acesso ao Bisszyt",
      "mail.body": "Toca no bot\xE3o para entrar no Bisszyt. O link vale 15 minutos e s\xF3 uma vez.",
      "mail.button": "Entrar no Bisszyt",
      "mail.ignore": "N\xE3o pediste isto? Ignora este e-mail.",
      "cm.emailLabel": "E-mail",
      "cm.emailSend": "Enviar link",
      "cm.emailSent": "Link enviado. Abre o e-mail neste dispositivo e toca no bot\xE3o.",
      "cm.emailFail": "O envio falhou. Tenta mais tarde.",
      "cm.emailMany": "Demasiadas tentativas. Tenta daqui a 15 minutos.",
      "cm.or": "ou",
      "cm.loginOk": "Tens sess\xE3o iniciada.",
      "cm.loginBad": "Este link expirou ou j\xE1 foi usado.",
      "shop.payMixed": "Pagar: {w} carteira + {c} cart\xE3o",
      "adm.st.new": "Nova",
      "adm.st.ordered": "Encomendada",
      "adm.st.shipped": "Enviada",
      "adm.st.cancelled": "Cancelada",
      "trial.ends": "O teu teste gr\xE1tis termina {day}; depois come\xE7a a subscri\xE7\xE3o: {price}. Se n\xE3o quiseres, podes cancelar hoje.",
      "pro.tl.day5B": "Lembramos-te na app 2 dias antes do fim",
      "ch.made": "Feita para os lagos su\xED\xE7os",
      "cm.allCH": "Toda a Su\xED\xE7a",
      "cm.emptyFeed": "Ainda sem publica\xE7\xF5es. Partilha a primeira captura!",
      "cm.like": "Petri Heil",
      "cm.comments": "Coment\xE1rios",
      "cm.showComments": "Coment\xE1rios ({n})",
      "cm.loadMore": "Carregar mais",
      "cm.featured": "Perfil em destaque",
      "cm.menu": "Op\xE7\xF5es",
      "cm.noComments": "Ainda sem coment\xE1rios. Escreve o primeiro.",
      "cm.writeComment": "Escreve um coment\xE1rio\u2026",
      "cm.send": "Enviar",
      "cm.noPosts": "Ainda sem publica\xE7\xF5es.",
      "cm.caption": "Descri\xE7\xE3o",
      "cm.captionPh": "Como apanhaste? Isco, hora, tempo\u2026",
      "cm.length": "Comprimento (cm)",
      "jr.shareCommunity": "Partilhar na comunidade",
      "im.title": "Convidar compensa: as contas",
      "im.friends": "Amigos",
      "im.monthlyPlan": "Plano mensal",
      "im.yearlyPlan": "Plano anual",
      "im.sets": "Exemplo: 10 amigos no plano mensal valem {n} sets drop shot de {set} por ano.",
      "im.note": "15 % por pagamento: {m} no mensal, {y} no anual. S\xF3 quando o teu amigo paga mesmo.",
      "adm.orders": "Encomendas ({n})",
      "adm.none": "Ainda n\xE3o h\xE1 encomendas.",
      "shop.walletHas": "Na tua carteira: {v}",
      "shop.payWallet": "Pagar com a carteira: {v}",
      "shop.ordered": "Encomenda recebida. Encomendamos na Decathlon e enviamos para a tua morada.",
      "shop.orderFail": "A encomenda falhou. Verifica a morada e tenta de novo.",
      "shop.a.name": "Nome completo",
      "shop.a.street": "Rua e n\xFAmero",
      "shop.a.zip": "C\xF3digo postal",
      "shop.a.city": "Localidade",
      "qc.petri": "Petri Heil, {name}! Mostra a um amigo pescador.",
      "qc.petri0": "Petri Heil! Mostra a um amigo pescador.",
      "wl.title": "A minha carteira",
      "wl.pitch": "Convida amigos pescadores: em cada pagamento deles, 15 % v\xE3o para a tua carteira. Usas para encomendar material.",
      "wl.yourCode": "O teu c\xF3digo de convite",
      "wl.invite": "Convidar um amigo",
      "wl.active": "amigos ativos",
      "wl.perMonth": "por m\xEAs agora",
      "wl.pending": "pendente",
      "wl.toOrder": "Faltam {v} para a primeira encomenda (m\xEDnimo CHF 30)",
      "wl.canOrder": "Podes encomendar com a carteira",
      "wl.codePh": "C\xF3digo de convite (se tiveres)",
      "wl.redeem": "Usar",
      "wl.claimed": "C\xF3digo adicionado, obrigado!",
      "wl.rules": "O cr\xE9dito s\xF3 \xE9 adicionado nos dias em que o teu amigo paga e fica dispon\xEDvel ap\xF3s 14 dias. Um pagamento reembolsado anula o cr\xE9dito. O saldo n\xE3o \xE9 pago em dinheiro, \xE9 usado em material. S\xF3 ganhas com as pessoas que convidaste diretamente.",
      "wl.shareText": "{name} convida-te para o Bisszyt: a melhor hora de pesca pelo lago, vento e temperatura da \xE1gua. O meu c\xF3digo: {code}",
      "wl.st.none": "n\xE3o come\xE7ou",
      "wl.st.trial": "em teste",
      "wl.st.active": "ativo",
      "wl.st.past_due": "pagamento pendente",
      "wl.st.canceled": "terminado",
      "wl.e.code": "C\xF3digo inv\xE1lido.",
      "wl.e.already": "J\xE1 tens um c\xF3digo de convite.",
      "wl.e.too_late": "Um c\xF3digo s\xF3 pode ser adicionado nos 7 dias ap\xF3s o registo.",
      "wl.e.already_paying": "Depois de subscrever n\xE3o \xE9 poss\xEDvel adicionar um c\xF3digo.",
      "wl.e.unknown": "N\xE3o encontr\xE1mos este c\xF3digo.",
      "wl.e.self": "N\xE3o podes usar o teu pr\xF3prio c\xF3digo.",
      "pro.tl.today": "Hoje",
      "pro.tl.todayB": "Tudo aberto, CHF 0",
      "pro.tl.day5": "Dia 5",
      "pro.tl.day7": "Dia 7",
      "pro.tl.day7B": "A subscri\xE7\xE3o come\xE7a: {v}; cancela quando quiseres",
      "pro.manage": "Gerir subscri\xE7\xE3o",
      "pro.fail": "Algo correu mal. Tenta de novo.",
      "gate.kicker": "Gr\xFCezi! Hoje no teu s\xEDtio:",
      "gate.window": "Melhor hora {w}",
      "gate.noWindow": "Hoje n\xE3o h\xE1 uma janela claramente boa",
      "gate.score": "Nota do dia {n}/100",
      "shop.title": "Sets de montagem",
      "shop.intro": "Tudo o que um m\xE9todo precisa numa lista. Os produtos s\xE3o encomendados para ti na Decathlon Su\xED\xE7a e enviados para a tua morada.",
      "shop.setFor": "Set para {tech}",
      "shop.partsOnly": "S\xF3 acess\xF3rios",
      "shop.complete": "Com cana + carreto",
      "shop.view": "Ver na Decathlon",
      "shop.add": "Adicionar ao carrinho",
      "shop.added": "Adicionado ao carrinho",
      "shop.cart": "Carrinho",
      "shop.clear": "Esvaziar",
      "shop.total": "Total",
      "shop.left": "Faltam {v} para encomendar (m\xEDnimo CHF 30)",
      "shop.ready": "Pronto para encomendar",
      "shop.order": "Encomendar",
      "shop.soon": "Encomenda, carteira e pagamento abrem com o lan\xE7amento na App Store / Google Play.",
      "shop.note": "Pre\xE7os da decathlon.ch a {date}, podem mudar; vale o pre\xE7o no momento da encomenda. As imagens s\xE3o desenhos do tipo de artigo, n\xE3o fotos.",
      "shop.patent": "As amostras artificiais exigem licen\xE7a em muitos lagos; consulta as regras do lago.",
      "shop.openSet": "Set para este m\xE9todo: {v}",
      "shop.myRods": "As minhas canas",
      "gk.rod": "Cana: lan\xE7a o isco e transmite o toque",
      "gk.reel": "Carreto: guarda a linha e recolhe o peixe",
      "gk.braid": "Multifilamento: sem elasticidade, o toque chega direto",
      "gk.fluoro": "Baixada de fluorcarbono: quase invis\xEDvel na \xE1gua",
      "gk.dsweight": "Chumbo drop shot: mant\xE9m a montagem no fundo",
      "gk.hook": "Anz\xF3is: para drop shot e wacky",
      "gk.softbait": "Amostra de silicone: imita um peixe pequeno",
      "gk.jighead": "Cabe\xE7a de jig: peso e anzol num s\xF3",
      "gk.leader": "Baixada de a\xE7o: indispens\xE1vel contra os dentes do l\xFAcio",
      "gk.shadset": "Amostras de silicone j\xE1 montadas",
      "set.privacy": "Privacidade",
      "cm.joinHint": "Um toque para entrar e partilhar a tua captura",
      "cm.post": "Partilhar captura",
      "cm.latest": "\xDAltimas capturas da comunidade",
      "cm.ctaLive": "Partilha a foto da tua captura e, se quiseres, o s\xEDtio, para outros pescadores verem.",
      "cm.delete": "Apagar",
      "cm.report": "Denunciar",
      "cm.reported": "Denunciado, obrigado.",
      "cm.posted": "Partilhado!",
      "cm.signinT": "Entrar",
      "cm.signinB": "Inicia sess\xE3o para partilhar a captura. S\xF3 guardamos o nome e o e-mail; n\xFAmero e s\xEDtio s\xE3o opcionais.",
      "cm.signinFail": "N\xE3o foi poss\xEDvel entrar. Tenta de novo.",
      "cm.signinPrivacy": "Podes apagar a conta e todas as publica\xE7\xF5es a qualquer momento em Defini\xE7\xF5es > Perfil.",
      "cm.needPhoto": "Escolhe uma foto.",
      "cm.postFail": "N\xE3o foi poss\xEDvel partilhar. Verifica a liga\xE7\xE3o e tenta de novo.",
      "cm.pickPhoto": "Escolher foto",
      "cm.species": "Peixe",
      "cm.date": "Data",
      "cm.place": "S\xEDtio",
      "cm.placeNote": "A localiza\xE7\xE3o exata n\xE3o \xE9 guardada, s\xF3 o nome do s\xEDtio que escreves. Os dados de localiza\xE7\xE3o da foto s\xE3o removidos antes do envio.",
      "cm.sending": "A enviar\u2026",
      "cm.publish": "Partilhar",
      "pf.account": "Sess\xE3o: {email}",
      "pf.signout": "Sair",
      "pf.delAccount": "Apagar conta",
      "pf.delConfirm": "Tens a certeza? Toca outra vez: a conta e todas as publica\xE7\xF5es ser\xE3o apagadas",
      "pf.syncFail": "N\xE3o foi poss\xEDvel guardar o perfil na conta.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, um passo \xE0 frente em cada sa\xEDda",
      "pro.sub": "Experimenta {n} dias gr\xE1tis e depois continua anual ou mensal.",
      "pro.yearly": "Anual",
      "pro.monthly": "Mensal",
      "pro.year": "ano",
      "pro.month": "m\xEAs",
      "pro.perMonth": "apenas {v} por m\xEAs",
      "pro.vsMonthly": "{v} por ano no plano mensal",
      "pro.flex": "Cancela em qualquer m\xEAs",
      "pro.value": "{m} por m\xEAs: menos do que uma caixa de amostras de silicone na Decathlon ({p}). Em troca, todos os dias durante um ano o momento e a montagem certos.",
      "pro.f.ch": "Toda a Su\xED\xE7a: regras oficiais de 36 lagos, defesos e tamanhos m\xEDnimos",
      "pro.f.days": "Previs\xE3o a 10 dias: vento, rajadas, chuva e press\xE3o hora a hora",
      "pro.f.water": "Temperatura da \xE1gua e mapa de profundidade de 22 lagos",
      "pro.f.best": "Todos os dias as melhores horas e a an\xE1lise do peixe-alvo",
      "pro.f.tackle": "Material para as condi\xE7\xF5es: 15 m\xE9todos, peso, cor, recolha",
      "pro.f.map": "O teu s\xEDtio no mapa, pontos de margem e percurso",
      "pro.f.log": "Di\xE1rio de capturas e uma previs\xE3o que aprende com as tuas capturas",
      "pro.f.community": "Comunidade: capturas e s\xEDtios de outros pescadores",
      "pro.f.noads": "Uso ilimitado, sem an\xFAncios",
      "pro.cta": "Come\xE7ar {n} dias gr\xE1tis",
      "pro.soon": "A subscri\xE7\xE3o come\xE7a com o lan\xE7amento na App Store e no Google Play. At\xE9 l\xE1 est\xE1 tudo aberto gr\xE1tis.",
      "pf.createT": "Cria o teu perfil",
      "pf.createB": "Basta o teu nome: a app fala contigo pelo nome. Foto, n\xFAmero e s\xEDtio preferido s\xF3 se quiseres.",
      "pf.create": "Criar",
      "pf.edit": "Editar",
      "pf.phonePublic": "vis\xEDvel para outros pescadores",
      "pf.phoneHidden": "oculto",
      "pf.needName": "Escreve o teu nome.",
      "pf.badEmail": "O e-mail n\xE3o parece v\xE1lido.",
      "pf.badPhone": "O n\xFAmero de telefone n\xE3o parece v\xE1lido.",
      "pf.badPhoto": "N\xE3o foi poss\xEDvel ler a foto.",
      "pf.photo": "Foto",
      "pf.photoRemove": "Remover",
      "pf.name": "Nome",
      "pf.email": "E-mail",
      "pf.phone": "Telefone",
      "pf.optional": "opcional",
      "pf.showPhone": "Mostrar o meu n\xFAmero a outros pescadores (para pescar juntos)",
      "pf.spot": "S\xEDtio preferido",
      "pf.useSpot": "S\xEDtio atual",
      "pf.local": "Por agora o teu perfil s\xF3 fica guardado neste dispositivo. Quando as contas chegarem poder\xE1s transferi-lo.",
      "pf.save": "Guardar",
      "pf.cancel": "Cancelar",
      "pf.delete": "Apagar perfil",
      "pf.askT": "Vamos conhecer-te?",
      "pf.askB": "Usas o Bisszyt h\xE1 alguns dias. Com o teu nome a app fala contigo de forma pessoal. S\xE3o 10 segundos, o resto \xE9 opcional.",
      "pf.later": "Agora n\xE3o",
      "gr.m": "Bom dia, {name}",
      "gr.d": "Boa tarde, {name}",
      "gr.e": "Boa noite, {name}",
      "gr.n": "Boa noite, {name}",
      "share.cta": "Enviar a um amigo pescador",
      "share.text": "Com esta app vejo a melhor hora de pesca pelo lago, vento e temperatura da \xE1gua. D\xE1 uma vista de olhos:",
      "share.textName": "{name} recomenda-te o Bisszyt: a melhor hora de pesca pelo lago, vento e temperatura da \xE1gua, e a montagem certa.",
      "share.copied": "Link copiado",
      "cm.tab": "Comunidade",
      "cm.dev": "Programador da app",
      "cm.spot": "S\xEDtio preferido",
      "cm.posts": "Publica\xE7\xF5es: {n}",
      "cm.verified": "Conta verificada",
      "cm.ctaT": "Mostra aqui tamb\xE9m a tua captura",
      "cm.ctaB": "Em breve cada um poder\xE1 abrir o seu perfil: partilhar a captura com foto, mostrar se quiser o s\xEDtio preferido e pescar com outros pescadores. Regista j\xE1 as tuas capturas.",
      "cm.ctaBtn": "Registar captura",
      "tk.noneGood": "Nenhum m\xE9todo encaixa mesmo nesta hora e neste ponto; abaixo a op\xE7\xE3o menos m\xE1.",
      "tk.weak": "Fraco agora ({n})",
      "tk.fit": "Adequa\xE7\xE3o {n}",
      "tk.freeArtificial": "Sem licen\xE7a (pesca livre), muitos lagos s\xF3 permitem isco natural (p. ex. Bodensee, Walensee, Z\xFCrichsee). Amostras como jig, drop shot ou colher costumam exigir licen\xE7a; consulte as regras do lago.",
      "tk.freeNatural": "Isco natural: o tipo que a pesca livre sem licen\xE7a permite em muitos lagos (p. ex. Bodensee, Walensee, Z\xFCrichsee); os detalhes mudam de lago para lago.",
      "tk.lakeGear": "{lake}: regras oficiais de material",
      "adv.c.worm": "Minhoca fresca ou larvas",
      "adv.c.deadbait": "Peixes pequenos do mesmo lago (consulte as regras)",
      "adv.s.still": "Deixe parado, mexa muito levemente de vez em quando"
    };
  }
});

// ../src/i18n/sq.ts
var sq;
var init_sq = __esm({
  "../src/i18n/sq.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    sq = {
      "app.updated": "P\xEBrdit\xEBsuar {age}",
      "app.loading": "Duke u ngarkuar\u2026",
      "app.auto": "automatikisht \xE7do 10 min",
      "app.newVersion": "Ka nj\xEB version t\xEB ri.",
      "app.update": "P\xEBrdit\xEBso",
      "app.refresh": "Rifresko",
      "tab.panel": "P\xEBrmbledhje",
      "tab.forecast": "Parashikimi",
      "tab.fish": "Peshqit",
      "tab.map": "Harta",
      "tab.more": "Ditari",
      "spot.select": "Zgjidh vendin",
      "spot.fromMap": "Zgjidh n\xEB hart\xEB",
      "spot.main": "Halbinsel Au \xB7 Skela",
      "err.section": "Ky seksion nuk u ngarkua",
      "err.retry": "Provo p\xEBrs\xEBri",
      "time.now": "tani",
      "time.min": "para {n} min",
      "time.hour": "para {n} or\xEBsh",
      "time.day": "para {n} dit\xEBsh",
      "day.today": "Sot",
      "day.tomorrow": "Nes\xEBr",
      "slot.sabah": "M\xEBngjes",
      "slot.ogle": "Mesdit\xEB",
      "slot.os": "Pasdite",
      "slot.aksam": "Mbr\xEBmje",
      "slot.past": "Kaloi",
      "kind.MEASURED": "Matur",
      "kind.FORECAST": "Parashikim",
      "kind.MODELLED": "Model",
      "kind.DERIVED": "Llogaritur",
      "kind.HEURISTIC": "Rregull praktik",
      "kind.HISTORICAL": "Historik",
      "kind.UNAVAILABLE": "Pa t\xEB dh\xEBna",
      "src.live": "i p\xEBrdit\xEBsuar",
      "src.cached": "nga memoria",
      "src.error": "gabim",
      "src.loading": "duke u ngarkuar",
      "lvl.iyi": "Mir\xEB",
      "lvl.orta": "Mesatar",
      "lvl.kotu": "Dob\xEBt",
      "lvl.yok": "Pa t\xEB dh\xEBna",
      "score.veryGood": "Shum\xEB mir\xEB",
      "score.good": "Mir\xEB",
      "score.ok": "Mesatar",
      "score.weak": "Dob\xEBt",
      "score.blocked": "Jo i p\xEBrshtatsh\xEBm",
      "dayT.veryGood": "Dit\xEB shum\xEB e mir\xEB",
      "dayT.good": "Dit\xEB e mir\xEB",
      "dayT.ok": "Dit\xEB mesatare",
      "dayT.weak": "Dit\xEB e dob\xEBt",
      "r.wind.calm": "Qet\xEB",
      "r.wind.light": "I leht\xEB",
      "r.wind.moderate": "I moderuar",
      "r.wind.fresh": "I fresk\xEBt",
      "r.wind.strong": "Shum\xEB i fort\xEB",
      "r.gust.ok": "Qet\xEB",
      "r.gust.care": "Kujdes",
      "r.gust.hard": "T\xEB forta",
      "r.gust.danger": "T\xEB rrezikshme",
      "r.rain.dry": "That\xEB",
      "r.rain.light": "Shum\xEB i leht\xEB",
      "r.rain.rain": "Me shi",
      "r.rain.heavy": "Shi i fort\xEB",
      "r.press.falling": "N\xEB r\xEBnie",
      "r.press.steady": "E q\xEBndrueshme",
      "r.press.rising": "N\xEB rritje t\xEB shpejt\xEB",
      "r.side.on": "nga liqeni drejt bregut",
      "r.side.off": "nga toka drejt liqenit",
      "r.side.cross": "p\xEBrgjat\xEB bregut",
      "r.noData": "Pa t\xEB dh\xEBna",
      "dir.variable": "Pa drejtim (shum\xEB i dob\xEBt)",
      "dir.0": "Nga veriu",
      "dir.1": "Nga veri-verilindja",
      "dir.2": "Nga verilindja",
      "dir.3": "Nga lindje-verilindja",
      "dir.4": "Nga lindja",
      "dir.5": "Nga lindje-juglindja",
      "dir.6": "Nga juglindja",
      "dir.7": "Nga jug-juglindja",
      "dir.8": "Nga jugu",
      "dir.9": "Nga jug-jugper\xEBndimi",
      "dir.10": "Nga jugper\xEBndimi",
      "dir.11": "Nga per\xEBndim-jugper\xEBndimi",
      "dir.12": "Nga per\xEBndimi",
      "dir.13": "Nga per\xEBndim-veriper\xEBndimi",
      "dir.14": "Nga veriper\xEBndimi",
      "dir.15": "Nga veri-veriper\xEBndimi",
      "face.0": "veri",
      "face.1": "veri-verilindje",
      "face.2": "verilindje",
      "face.3": "lindje-verilindje",
      "face.4": "lindje",
      "face.5": "lindje-juglindje",
      "face.6": "juglindje",
      "face.7": "jug-juglindje",
      "face.8": "jug",
      "face.9": "jug-jugper\xEBndim",
      "face.10": "jugper\xEBndim",
      "face.11": "per\xEBndim-jugper\xEBndim",
      "face.12": "per\xEBndim",
      "face.13": "per\xEBndim-veriper\xEBndim",
      "face.14": "veriper\xEBndim",
      "face.15": "veri-veriper\xEBndim",
      "wx.clear": "Kthjell\xEBt",
      "wx.partly": "Pjes\xEBrisht me re",
      "wx.cloud": "Vran\xEBt",
      "wx.fog": "Mjegull",
      "wx.drizzle": "Shi i im\xEBt",
      "wx.rain": "Shi",
      "wx.snow": "Bor\xEB",
      "wx.showers": "Rrebeshe",
      "wx.snowShowers": "Rrebeshe bore",
      "wx.storm": "Stuhi me bubullima",
      "wx.variable": "E ndryshueshme",
      "wx.unknown": "E panjohur",
      "q.wind": "Era",
      "q.gust": "Shp\xEBrthimet",
      "q.rain": "Shiu",
      "q.pressure": "Presioni",
      "q.air": "Ajri",
      "q.water": "Uji",
      "q.waterModel": "Uji (model)",
      "q.feels": "ndihet {v}\xB0",
      "q.cloud": "re {v}%",
      "q.time": "Ora",
      "u.kmh": "km/h",
      "d.bestHour": "Ora m\xEB e mir\xEB {time} \xB7 {species}",
      "d.legend.good": "Mir\xEB",
      "d.legend.ok": "Mesatar",
      "d.legend.weak": "Dob\xEBt",
      "d.legend.none": "Jo i p\xEBrshtatsh\xEBm / nat\xEB",
      "d.wxStrip": "Moti sipas or\xEBs",
      "d.week": "10 dit\xEB",
      "d.farNote": "Dit\xEB e larg\xEBt: vet\xEBm modeli ECMWF, mund t\xEB ndryshoj\xEB sa m\xEB af\xEBr t\xEB vij\xEB data. T\xEB dh\xEBnat rifreskohen \xE7do 10 minuta.",
      "d.farTag": "1 model",
      "d.hourly": "Pjes\xEBt e dit\xEBs",
      "d.bestTag": "Dita m\xEB e mir\xEB",
      "d.statWind": "Era, km/h",
      "d.statGust": "Shp\xEBrthimet, km/h",
      "d.bySpecies": "Sipas llojit",
      "d.nowMeasured": "Matur {time} ({age}) \xB7 stacioni {station}, {km} km",
      "d.depth": "Thell\xEBsia nga skela drejt liqenit",
      "d.sources": "Burimet e t\xEB dh\xEBnave dhe aktualiteti",
      "d.danger": "{what} pritet rreth or\xEBs {time}.",
      "d.dangerStorm": "Stuhi me bubullima",
      "d.dangerGust": "Shp\xEBrthime t\xEB rrezikshme ({v} km/h)",
      "d.best.great": "M\xEB e mira {ranges}",
      "d.best.good": "Mir\xEB: {ranges}",
      "d.best.none": "Asnj\xEB dritare qart\xEBsisht e mir\xEB",
      "d.flag.storm": "rrezik stuhie",
      "d.flag.gusty": "shp\xEBrthime t\xEB forta",
      "d.flag.rainy": "me shi",
      "d.and": " dhe ",
      "slot.bestAt": "M\xEB mir\xEB: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Skela",
      "p.lake": "liqeni",
      "p.light": "Kallam i leht\xEB (~30 m hedhje): fundi rreth {d} m",
      "p.heavy": "Jig i r\xEBnd\xEB (~50 m hedhje): fundi rreth {d} m",
      "p.shallow": "{m} m e para t\xEB cek\xEBta nuk jan\xEB matur (m\xEB pak se 5 m).",
      "p.loading": "Duke ngarkuar thell\xEBsit\xEB\u2026",
      "p.none": "Nuk ka profil thell\xEBsie p\xEBr k\xEBt\xEB vend.",
      "h.close": "Mbyll",
      "h.why": "{label} \u2014 pse?",
      "h.model": "Modeli: {m} \xB7 Pik\xEBt jan\xEB rregull praktik, jo garanci kapjeje.",
      "h.windIs": "Era fryn {side}.",
      "h.lastModel": "(vlera e fundit e modelit)",
      "f.numbers": "Vlerat p\xEBr or\xEB",
      "f.hideNumbers": "Fshih vlerat",
      "f.colorNote": "Ngjyra: jeshile mir\xEB, e verdh\xEB mesatar, e kuqe dob\xEBt. Era dhe shp\xEBrthimet n\xEB km/h, shiu n\xEB mm/h. Prek nj\xEB rresht \u2192 detajet e asaj ore.",
      "f.models": "Cili model p\xEBrdoret?",
      "f.hideModels": "Fshih info p\xEBr modelin",
      "f.hours": "{n} or\xEB",
      "f.noData": "pa t\xEB dh\xEBna",
      "f.modelsNote": "P\xEBr \xE7do or\xEB p\xEBrdoret modeli m\xEB i sakt\xEB i disponuesh\xEBm: {list}.",
      "fi.goodHours": "Or\xEB t\xEB mira: {ranges}",
      "fi.noGood": "Nuk ka or\xEB qart\xEBsisht t\xEB mira p\xEBr k\xEBt\xEB lloj.",
      "fi.peak": "kulmi {time}",
      "fi.note": "Prek nj\xEB shirit me ngjyr\xEB \u2192 shpjegimi i asaj ore. Pik\xEBt jan\xEB rregull praktik. Ke {n} regjistrime.",
      "fi.learnOn": "Pik\xEBt tani marrin parasysh edhe kapjet e tua.",
      "fi.learnOff": "Pas 20 regjistrimesh pik\xEBt fillojn\xEB t\xEB m\xEBsojn\xEB nga kapjet e tua.",
      "fi.mine": "Nga ditari yt",
      "fi.insight": "{species}: shumica e kapjeve t\xEB tua me er\xEB {wind} km/h dhe n\xEB {slot} ({n} regjistrime).",
      "fi.techniques": "Teknika p\xEBr {species}",
      "hb.early": "agim",
      "hb.morning": "m\xEBngjes",
      "hb.noon": "mesdit\xEB",
      "hb.afternoon": "pasdite",
      "hb.evening": "mbr\xEBmje",
      "fx.safety": "Siguria",
      "fx.gust": "Shp\xEBrthimet",
      "fx.hours": "Oraret e lejuara",
      "fx.season": "Stina",
      "fx.wind": "Era",
      "fx.onshore": "Er\xEB drejt bregut",
      "fx.offshore": "Er\xEB nga toka",
      "fx.cross": "Er\xEB an\xEBsore",
      "fx.side": "Drejtimi i bregut",
      "fx.waves": "Val\xEBt",
      "fx.light": "Drita",
      "fx.pressure": "Presioni",
      "fx.water": "Temperatura e ujit",
      "fx.wtrend": "Prirja e ujit",
      "fx.cloud": "Ret\xEB",
      "fx.rain": "Shiu",
      "fx.depth": "Thell\xEBsia",
      "fx.personal": "Regjistrimet e tua",
      "fx.closed": "Periudh\xEB ndalimi",
      "fd.closed": "Ky lloj tani \xEBsht\xEB n\xEB periudh\xEB ndalimi n\xEB k\xEBt\xEB liqen \u2014 l\xEBshoje menj\xEBher\xEB \xE7do kapje.",
      "fd.protected": "Ky lloj \xEBsht\xEB i mbrojtur gjith\xEB vitin n\xEB k\xEBt\xEB liqen.",
      "fd.storm": "Pritet stuhi me bubullima \u2014 kallami prej karboni t\xEBrheq rrufen\xEB, largohu nga bregu.",
      "fd.gustDanger": "Shp\xEBrthime {v} km/h \u2014 rrezik.",
      "fd.gustCare": "Shp\xEBrthime {v} km/h \u2014 hedhja dhe kontrolli t\xEB v\xEBshtira.",
      "fd.hours": "Jasht\xEB orareve t\xEB lejuara t\xEB peshkimit n\xEB k\xEBt\xEB liqen.",
      "fd.spawn": "Periudh\xEB e mundshme pjelljeje \u2014 trajtoji peshqit me kujdes, mendo t'i l\xEBshosh.",
      "fd.season.top": "Stin\xEB shum\xEB e mir\xEB (ushqyerja e vjesht\xEBs).",
      "fd.season.good": "Stin\xEB e mir\xEB.",
      "fd.season.weak": "Stin\xEB e dob\xEBt \u2014 peshqit jan\xEB thell\xEB dhe t\xEB plog\xEBsht.",
      "fd.season.mid": "Stin\xEB mesatare.",
      "fd.wind.none": "Pa t\xEB dh\xEBna p\xEBr er\xEBn.",
      "fd.wind.calm": "Qet\xEB ({v} km/h) \u2014 hedhje e leht\xEB, kontakt i qart\xEB me fundin.",
      "fd.wind.light": "Er\xEB e leht\xEB ({v} km/h) \u2014 mir\xEB.",
      "fd.wind.fresh": "Er\xEB e fresk\xEBt ({v} km/h) \u2014 kontakti me fundin me karrem t\xEB leht\xEB v\xEBshtir\xEBsohet.",
      "fd.wind.strong": "Er\xEB shum\xEB e fort\xEB ({v} km/h) \u2014 e v\xEBshtir\xEB p\xEBr t'u kontrolluar.",
      "fd.onshore": "Era fryn nga liqeni drejt bregut: peshqit e vegj\xEBl shtyhen drejt bregut.",
      "fd.onshoreStrong": "Er\xEB e fort\xEB drejt bregut: val\xEB dhe sp\xEBrkatje, kujdes.",
      "fd.offshore": "Era fryn nga toka drejt liqenit: uji pran\xEB bregut mbetet i qet\xEB.",
      "fd.cross": "Er\xEB an\xEBsore: zhvendosje e leht\xEB, kontroll i leht\xEB.",
      "fd.side.unknown": "Drejtimi i bregut i panjohur ose er\xEB shum\xEB e dob\xEBt.",
      "fd.waves": "Val\xEB t\xEB vler\xEBsuara ~{cm} cm ({km} km uj\xEB i hapur nga era) \u2014 karremet e lehta kontrollohen me v\xEBshtir\xEBsi.",
      "fd.light.twilight": "Agim ose muzg \u2014 koha m\xEB aktive.",
      "fd.light.nightZander": "Err\xEBsir\xEB \u2014 tani gjuan sanxhari (Zander).",
      "fd.light.night": "Err\xEBsir\xEB \u2014 ky lloj gjuan me sy, aktivitet i ul\xEBt.",
      "fd.light.bright": "Diell i fort\xEB mesdite \u2014 sanxhari t\xEBrhiqet n\xEB thell\xEBsi.",
      "fd.light.soft": "Dit\xEB e vran\xEBt \u2014 drit\xEB e but\xEB.",
      "fd.press.falling": "Presioni n\xEB r\xEBnie ({v} hPa / 3 or\xEB) \u2014 ushqyerje para frontit.",
      "fd.press.rising": "Presioni rritet shpejt (+{v} hPa / 3 or\xEB) \u2014 qet\xEBsi pas frontit.",
      "fd.press.post": "+{v} hPa n\xEB 24 or\xEB \u2014 pas nj\xEB fronti.",
      "fd.press.steady": "Presion i q\xEBndruesh\xEBm.",
      "fd.water.ok": "{v} \xB0C (model) \u2014 e p\xEBrshtatshme.",
      "fd.water.out": "{v} \xB0C (model) \u2014 jasht\xEB intervalit t\xEB preferuar {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Temperatura e ujit nuk disponohet.",
      "fd.wtrend.cool": "Uji po ftohet ({v} \xB0C/dit\xEB).",
      "fd.wtrend.warm": "Uji po ngrohet (+{v} \xB0C/dit\xEB).",
      "fd.cloud": "Qiell i vran\xEBt ({v}%).",
      "fd.rain.mod": "Shi i vazhduesh\xEBm {v} mm/h \u2014 kontrolli i karremit dhe q\xEBndrimi n\xEB breg m\xEB t\xEB v\xEBshtir\xEB.",
      "fd.rain.shower": "Rrebeshe: aj\xEBr i paq\xEBndruesh\xEBm, shp\xEBrthime t\xEB papritura t\xEB mundshme.",
      "fd.rain.risk": "Mund\xEBsi shiu {v}\xA0%.",
      "fd.rain.heavy": "Shi i fort\xEB {v} mm/h \u2014 keq p\xEBr peshkim nga bregu.",
      "fd.rain.light": "Shi i leht\xEB {v} mm/h \u2014 pak ndikim te kafshimi.",
      "fd.depth.none": "Nuk ka uj\xEB t\xEB matur m\xEB thell\xEB se 5 m brenda hedhjes.",
      "fd.depth.pike": "~{v} m brenda hedhjes \u2014 edhe mlyshi p\xEBrdor buz\xEBn.",
      "fd.depth.drop": "~{v} m brenda hedhjes \u2014 avantazh i buz\xEBs s\xEB thell\xEB.",
      "fd.personal.pos": "Ke kapur shpesh n\xEB kushte t\xEB ngjashme.",
      "fd.personal.neg": "Ke pak regjistrime n\xEB k\xEBto kushte.",
      "m.layerMap": "Harta",
      "m.layerAir": "Foto ajrore",
      "m.layerDepth": "Thell\xEBsia (ngjyra + vija 10 m)",
      "m.layerHill": "Relievi i fundit",
      "m.picked": "Pika e zgjedhur",
      "m.checking": "duke kontrolluar kantonin\u2026",
      "m.namePh": "Emri i vendit (p.sh. maja e skel\xEBs)",
      "m.save": "Ruaj si vend",
      "m.added": "U shtua dhe u zgjodh.",
      "m.spotN": "Vendi {n}",
      "m.saved": "Vendet e ruajtura",
      "m.delete": "Fshi",
      "m.about": "Rreth t\xEB dh\xEBnave t\xEB thell\xEBsis\xEB",
      "m.locating": "Duke gjetur vendndodhjen\u2026",
      "m.noGeo": "Vendndodhja nuk mb\xEBshtetet.",
      "m.geoAcc": "Sakt\xEBsi \xB1{m} m (vendndodhja mbetet n\xEB pajisje).",
      "m.geoErr": "Vendndodhja nuk disponohet: {e}",
      "m.main": "Skela e Au",
      "qc.button": "Kapje",
      "qc.saved": "{species} u ruajt \u2014 shto foto dhe gjat\xEBsin\xEB m\xEB von\xEB te Ditari \u203A Historiku.",
      "qc.failed": "Nuk u ruajt: {e}",
      "sp.Egli": "Perka (Egli)",
      "sp.Zander": "Sanxhari (Zander)",
      "sp.Hecht": "Mlyshi (Hecht)",
      "sp.Forelle": "Trofta",
      "sp.Felchen": "Koregoni (Felchen)",
      "sp.Seesaibling": "Salvelini arktik",
      "sp.\xC4sche": "Hiri (\xC4sche)",
      "sp.Di\u011Fer": "Tjet\xEBr",
      "mo.journal": "Kapjet",
      "mo.notify": "Njoftimet",
      "mo.guide": "Vlerat",
      "mo.rules": "Rregullat",
      "mo.tackle": "Pajisjet",
      "mo.reliability": "Besueshm\xEBria",
      "mo.sources": "Burimet",
      "j.new": "E re",
      "j.history": "Historiku",
      "j.stats": "Statistikat",
      "j.count": "Numri",
      "j.length": "Gjat\xEBsia (cm)",
      "j.weight": "Pesha (g)",
      "j.technique": "Teknika (drop shot, jig\u2026)",
      "j.bait": "Karremi / ngjyra / pesha",
      "j.note": "Sh\xEBnim",
      "j.when": "Ora (bosh = tani)",
      "j.photo": "Shto foto",
      "j.save": "Ruaj",
      "j.autoNote": "Moti, era, presioni dhe temperatura e ujit t\xEB asaj ore shtohen automatikisht. Gjith\xE7ka mbetet vet\xEBm n\xEB k\xEBt\xEB pajisje.",
      "j.all": "T\xEB gjitha",
      "j.total": "peshq gjithsej",
      "j.days": "dit\xEB",
      "j.bySpecies": "Sipas llojit",
      "j.byMonth": "Sipas muajit",
      "j.biggest": "Peshku m\xEB i madh",
      "j.biggestLen": "m\xEB i madhi {cm} cm",
      "j.export": "Eksporto (JSON)",
      "j.fish": "{n} peshq",
      "j.delete": "Fshi",
      "j.confirm": "Po, fshi",
      "j.cancel": "Anulo",
      "j.saveFail": "Nuk u ruajt: {e}",
      "n.title": "Njoftimet",
      "n.homescreen": "P\xEBr njoftime n\xEB iPhone: Safari \u2192 Ndaj \u2192 Shto n\xEB ekranin baz\xEB, pastaj hap aplikacionin nga ekrani baz\xEB.",
      "n.unsupported": "Kjo pajisje nuk mb\xEBshtet Web Push (k\xEBrkohet iOS 16.4 ose m\xEB i ri).",
      "n.storm": "Paralajm\xEBrim p\xEBr stuhi dhe shp\xEBrthime t\xEB rrezikshme (12 or\xEB para)",
      "n.daily": "\xC7do mbr\xEBmje n\xEB 19:00 \u2014 ora m\xEB e mir\xEB e nes\xEBrme",
      "n.enable": "Aktivizo njoftimet",
      "n.test": "D\xEBrgo prov\xEB",
      "n.disable": "\xC7aktivizo",
      "n.on": "U aktivizuan \u2713",
      "n.off": "U \xE7aktivizuan.",
      "n.testOk": "Njoftimi prov\xEB u d\xEBrgua \u2713",
      "n.testFail": "Prova d\xEBshtoi.",
      "n.note": "Paralajm\xEBrimet llogariten p\xEBr vendin kryesor Au. Paralajm\xEBrimi p\xEBr stuhi \xEBsht\xEB rregull i aplikacionit, jo paralajm\xEBrim zyrtar.",
      "n.denied": "Leja p\xEBr njoftime nuk u dha (Cil\xEBsimet e iPhone \u2192 Njoftimet \u2192 Bisszyt).",
      "n.noDevice": "Kjo pajisje ose shfletues nuk mb\xEBshtet njoftime.",
      "n.server": "Regjistrimi n\xEB server d\xEBshtoi (HTTP {s}).",
      "g.title": "\xC7far\xEB do t\xEB thon\xEB vlerat?",
      "g.wind": "Era 0\u201315 km/h \xEBsht\xEB mir\xEB (p\xEBrfshir\xEB qet\xEBsin\xEB): hedhje e leht\xEB, kontakt i qart\xEB me fundin. 15\u201322 mesatar, mbi 22 dob\xEBt.",
      "g.gust": "Shp\xEBrthime n\xEBn 30 qet\xEB, 30\u201340 kujdes, mbi 40 dob\xEBt, mbi 55 rrezik.",
      "g.dir": "Drejtimi = nga vjen era; shigjeta tregon ku fryn. Era drejt bregut shtyn peshqit e vegj\xEBl drejt skel\xEBs.",
      "g.rain": "Shiu: n\xEBn 0,5 mm n\xEB or\xEB llogaritet that\xEB, mbi 2 mm \xEBsht\xEB i fort\xEB.",
      "g.press": "Presioni: i q\xEBndruesh\xEBm ose n\xEB r\xEBnie t\xEB ngadalt\xEB \xEBsht\xEB mir\xEB; rritje mbi 2 hPa n\xEB 3 or\xEB (pas frontit) \xEBsht\xEB dob\xEBt.",
      "g.ownRules": "K\xEBto kufij jan\xEB rregulla praktike t\xEB aplikacionit, jo vlera zyrtare.",
      "g.water": "Temperatura e ujit (e preferuar sipas llojit)",
      "g.colors": "Ngjyrat e pik\xEBve",
      "g.colorsText": "70 e lart mir\xEB (80+ shum\xEB mir\xEB) \xB7 55\u201369 mesatar \xB7 n\xEBn 55 dob\xEBt \xB7 gri: nat\xEB, jasht\xEB orarit t\xEB lejuar ose stuhi",
      "g.pressRow": "i q\xEBndruesh\xEBm / n\xEB r\xEBnie",
      "g.pressBad": "n\xEB rritje t\xEB shpejt\xEB",
      "push.stormTitle": "Au: paralajm\xEBrim stuhie",
      "push.storm": "{what}, rreth or\xEBs {hour}:00.",
      "push.thunder": "Stuhi me bubullima",
      "push.gust": "Shp\xEBrthime t\xEB rrezikshme {v} km/h",
      "push.dailyTitle": "Nes\xEBr n\xEB Au",
      "push.daily": "M\xEB mir\xEB nes\xEBr: rreth or\xEBs {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Njoftimet funksionojn\xEB \u2713",
      "bite.tackleFor": "Pajisjet: {species}",
      "bite.title": "\xC7far\xEB kafshon k\xEBtu?",
      "bite.at": "p\xEBr or\xEBn {time}",
      "bite.rodYours": "Kallami yt: {rod}",
      "bite.rodGeneric": "Kallami i rekomanduar: hedhje {range} g",
      "bite.why": "Pse ky montim?",
      "bite.others": "Lloje t\xEB tjera",
      "leg.open": "E lejuar",
      "leg.closed": "Periudh\xEB ndalimi ({from}\u2013{to})",
      "leg.protected": "I mbrojtur gjith\xEB vitin",
      "leg.min": "min. {cm} cm",
      "leg.limit": "{n} n\xEB dit\xEB",
      "leg.noLimit": "pa kufi ditor",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Ngjyra natyrale (jeshile, kafe, argjend)",
      "adv.c.bright": "Ngjyra t\xEB ndezura (chartreuse, portokalli, e bardh\xEB)",
      "adv.c.dark": "Ngjyra t\xEB err\xEBta ose UV (e zez\xEB, vjollc\xEB, UV)",
      "adv.s.slow": "T\xEBrheqje shum\xEB e ngadalt\xEB, pauza t\xEB gjata",
      "adv.s.normal": "Rit\xEBm normal, pauza t\xEB shkurtra",
      "adv.s.fast": "T\xEBrheqje m\xEB e shpejt\xEB dhe e gjall\xEB",
      "adv.l.steel": "Fill \xE7eliku ose titani (t\xEB pakt\xEBn 7 kg) i detyruesh\xEBm",
      "adv.l.fluoroZ": "Fill fluorokarboni 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Fill fluorokarboni 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m thell\xEBsi brenda hedhjes: m\xEB i r\xEBnd\xEB q\xEB t\xEB arrij\xEB fundin.",
      "adv.r.wind": "Era {w} km/h: m\xEB i r\xEBnd\xEB kund\xEBr zhvendosjes s\xEB fillit.",
      "adv.r.calm": "Qet\xEB: m\xEB i leht\xEB, paraqitje m\xEB natyrale.",
      "adv.r.dark": "Err\xEBsir\xEB: nj\xEB siluet\xEB e err\xEBt dallohet m\xEB mir\xEB.",
      "adv.r.lowlight": "Pak drit\xEB ose uj\xEB i turbullt: ngjyrat e ndezura bien n\xEB sy.",
      "adv.r.clear": "Ndri\xE7im dhe uj\xEB i kthjell\xEBt: ngjyrat natyrale trembin m\xEB pak.",
      "q.leader": "Filli fundor",
      "q.colour": "Ngjyra",
      "q.speed": "T\xEBrheqja",
      "q.weight": "Pesha",
      "sg.title": "Peshqit e liqenit",
      "sg.lake": "Liqeni",
      "sg.where": "Ku?",
      "sg.how": "Si peshkohet",
      "sg.bait": "Karremet dhe montimi",
      "sg.best": "Koha m\xEB e mir\xEB",
      "sg.rules": "Rregulli i liqenit t\xEB Cyrihut",
      "sg.catch": "Kapjet e peshkatar\xEBve 2024: liqeni i Cyrihut {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Burimi: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, raporti vjetor 2024.",
      "sg.general": "K\xEBshillat bazohen n\xEB p\xEBrvoj\xEBn e p\xEBrgjithshme t\xEB peshkimit (rregulla praktike), pa garanci.",
      "sg.photo": "Foto: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Detaje",
      "sg.egli.where": "Brigje shk\xEBmbore, shtylla skelash dhe buz\xEB bar\xEBrash pran\xEB bregut; m\xEB thell\xEB n\xEB dim\xEBr (10\u201330 m).",
      "sg.egli.how": "Jig i vog\xEBl, drop shot ose lug\xEB e vog\xEBl pran\xEB fundit me k\xEBrcime t\xEB shkurtra.",
      "sg.egli.bait": "Shad ose krimb 5\u20137 cm; 5\u201314 g; fill fluorokarboni 0,20\u20130,25 mm.",
      "sg.egli.best": "Vjesht\xEB (shtator\u2013n\xEBntor), agim dhe muzg.",
      "sg.zander.where": "Buz\xEB t\xEB thella dhe struktura n\xEB fund, 10\u201325 m dit\xEBn; m\xEB lart n\xEB muzg dhe nat\xEBn.",
      "sg.zander.how": "Jig i r\xEBnd\xEB, t\xEBrheqje me shkall\xEB p\xEBrgjat\xEB fundit; kafshimet vijn\xEB zakonisht gjat\xEB r\xEBnies.",
      "sg.zander.bait": "Shad 10\u201312 cm, kok\xEB 14\u201328 g; fill fluorokarboni 0,28\u20130,30 mm.",
      "sg.zander.best": "Vjesht\xEB; agim, muzg dhe dit\xEB me re e er\xEB.",
      "sg.hecht.where": "Buz\xEB bar\xEBrash dhe kallamishte, skela, kalime nga uji i cek\xEBt n\xEB t\xEB thell\xEB.",
      "sg.hecht.how": "Rrotullues, lug\xEB, jerkbait ose shad t\xEB m\xEBdhenj me shpejt\xEBsi t\xEB ndryshme.",
      "sg.hecht.bait": "Karreme 10\u201320 cm, 15\u201340 g; fill \xE7eliku ose titani i detyruesh\xEBm.",
      "sg.hecht.best": "Vjesht\xEB dhe fillim dimri; gjith\xEB dit\xEBn, sidomos kur \xEBsht\xEB vran\xEBt.",
      "sg.forelle.where": "Uj\xEB i hapur pran\xEB tufave t\xEB peshqve t\xEB vegj\xEBl, n\xEB shtresa t\xEB fresk\xEBta e t\xEB thella; pran\xEB sip\xEBrfaqes n\xEB pranver\xEB.",
      "sg.forelle.how": "Hedhje t\xEB gjata nga bregu me lug\xEB ose wobbler; kapet kryesisht me trolling nga varka.",
      "sg.forelle.bait": "Lug\xEB 10\u201325 g, wobbler t\xEB holl\xEB; fill fluorokarboni 0,25\u20130,30 mm.",
      "sg.forelle.best": "Pranver\xEB (jasht\xEB periudh\xEBs s\xEB ndalimit); dit\xEB t\xEB fresk\xEBta me re.",
      "sg.felchen.where": "Uj\xEB i hapur, 5\u201340 m sipas stin\xEBs; ndonj\xEBher\xEB n\xEB sip\xEBrfaqe pas insekteve.",
      "sg.felchen.how": "Kryesisht peshkim vertikal nga varka me \xABHegene\xBB (varg nimfash); e v\xEBshtir\xEB nga bregu.",
      "sg.felchen.bait": "Nimfa t\xEB vogla, fill i holl\xEB 0,12\u20130,16 mm, maj\xEB e ndjeshme.",
      "sg.felchen.best": "Pranver\xEB dhe ver\xEB; dit\xEB t\xEB qeta pa er\xEB.",
      "sg.seesaibling.where": "Uj\xEB i ftoht\xEB dhe i thell\xEB, zakonisht n\xEBn 20 m.",
      "sg.seesaibling.how": "Peshkim vertikal n\xEB thell\xEBsi ose trolling; rrall\xEB nga bregu.",
      "sg.seesaibling.bait": "Lug\xEB e vog\xEBl, pilker ose nimf\xEB; pajisje e holl\xEB.",
      "sg.seesaibling.best": "Fund dimri dhe pranver\xEB (jasht\xEB periudh\xEBs s\xEB ndalimit).",
      "sg.aesche.where": "Uj\xEBra t\xEB rrjedhshme, t\xEB pastra e t\xEB ftohta; i rrall\xEB n\xEB liqen.",
      "sg.aesche.how": "I mbrojtur gjith\xEB vitin n\xEB liqenin e Cyrihut \u2014 l\xEBshoje menj\xEBher\xEB dhe me kujdes.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Shto te t\xEB preferuarat",
      "fav.remove": "Hiq nga t\xEB preferuarat",
      "fav.title": "T\xEB preferuarat",
      "fav.here": "Je k\xEBtu",
      "m.nearYou": "Vendi i ruajtur m\xEB i af\xEBrt: {name} ({d} m)",
      "m.follow": "Ndiq vendndodhjen time",
      "tab.guide": "Udh\xEBzuesi i peshqve",
      "fi.tabHours": "Dit\xEB pas dite",
      "leg.unknown": "Asnj\xEB rregull i dh\xEBn\xEB p\xEBr k\xEBt\xEB liqen",
      "leg.lakeNone": "Ky vend nuk \xEBsht\xEB n\xEB nj\xEB liqen t\xEB mb\xEBshtetur.",
      "leg.noteLake": "Rregullat e {lake} ({stand}). Liqenet e tjera kan\xEB rregulla t\xEB ndryshme.",
      "leg.limitNA": "kufiri ditor nuk jepet n\xEB dokument",
      "sp.Tr\xFCsche": "Burboti (Tr\xFCsche)",
      "sp.Rotauge": "Kuqalashi (Rotauge)",
      "sp.Rotfeder": "Skardinia (Rotfeder)",
      "sp.Brachsmen": "Brema (Brachsmen)",
      "sp.Schleie": "Linja (Schleie)",
      "sp.Karpfen": "Krapi",
      "sp.Alet": "Mlysh i bardh\xEB (Alet)",
      "sp.Hasel": "Hasel",
      "sp.Laube": "Gjuh\xEBza (Laube)",
      "sp.Kaulbarsch": "Kaulbarsch",
      "sp.Wels": "Mustaku (Wels)",
      "sp.Barbe": "Mustak\xEBza (Barbe)",
      "sp.Sonnenbarsch": "Perka e diellit",
      "sg.truesche.where": "Fund i thell\xEB dhe i ftoht\xEB; n\xEB dim\xEBr m\xEB af\xEBr bregut.",
      "sg.truesche.how": "Peshkim n\xEB fund nat\xEBn me krimb ose rrip peshku.",
      "sg.truesche.best": "Dim\xEBr (dhjetor\u2013shkurt), nat\xEBn.",
      "sg.rotauge.where": "Tufa pran\xEB bregut, p\xEBrgjat\xEB bar\xEBrave dhe skelave.",
      "sg.rotauge.how": "Plut\xEB me grep t\xEB vog\xEBl, larv\xEB, buk\xEB ose mis\xEBr.",
      "sg.rotauge.best": "Pranver\xEB dhe vjesht\xEB, gjith\xEB dit\xEBn.",
      "sg.rotfeder.where": "Zona bregu t\xEB cek\xEBta, me bar\xEBra e me diell, pran\xEB sip\xEBrfaqes.",
      "sg.rotfeder.how": "Plut\xEB e leht\xEB, buk\xEB ose larv\xEB n\xEB sip\xEBrfaqe.",
      "sg.rotfeder.best": "Ver\xEB, dit\xEB t\xEB ngrohta e t\xEB qeta.",
      "sg.brachsmen.where": "Rrafshe m\xEB t\xEB thella me fund t\xEB but\xEB.",
      "sg.brachsmen.how": "Feeder ose peshkim n\xEB fund me karrem t\xEBrheq\xEBs; krimb, larv\xEB, mis\xEBr.",
      "sg.brachsmen.best": "Fund vere dhe vjesht\xEB, mbr\xEBmje dhe nat\xEB.",
      "sg.schleie.where": "Kallamishte dhe bar\xEBra, zona t\xEB cek\xEBta me balt\xEB.",
      "sg.schleie.how": "Plut\xEB pak mbi fund; krimb ose mis\xEBr.",
      "sg.schleie.best": "Fillim vere, shum\xEB her\xEBt n\xEB m\xEBngjes.",
      "sg.karpfen.where": "Gjire t\xEB cek\xEBta q\xEB ngrohen dhe buz\xEB bar\xEBrash.",
      "sg.karpfen.how": "Peshkim n\xEB fund (hair rig), mis\xEBr ose boilie; durim.",
      "sg.karpfen.best": "Maj\u2013shtator, net t\xEB ngrohta.",
      "sg.alet.where": "Struktura bregu, skela dhe gryk\xEBderdhje p\xEBrrenjsh.",
      "sg.alet.how": "Plut\xEB me buk\xEB ose rrotullues i vog\xEBl.",
      "sg.alet.best": "Nga pranvera n\xEB vjesht\xEB.",
      "sg.hasel.where": "Pran\xEB bregut n\xEB uj\xEB t\xEB rrjedhsh\xEBm ose t\xEB trazuar.",
      "sg.hasel.how": "Plut\xEB e holl\xEB, larv\xEB.",
      "sg.hasel.best": "Pranver\xEB dhe vjesht\xEB.",
      "sg.laube.where": "Tufa t\xEB m\xEBdha n\xEB sip\xEBrfaqe, rreth skelave.",
      "sg.laube.how": "Plut\xEB shum\xEB e leht\xEB, grep shum\xEB i vog\xEBl, larv\xEB; kapet edhe si karrem.",
      "sg.laube.best": "Ver\xEB, gjith\xEB dit\xEBn.",
      "sg.kaulbarsch.where": "Fundi, gur\xEBt dhe shtyllat e skelave; bashk\xEB me perk\xEBn.",
      "sg.kaulbarsch.how": "Drop shot i vog\xEBl ose krimb n\xEBn plut\xEB.",
      "sg.kaulbarsch.best": "Gjith\xEB vitin, sidomos n\xEB vjesht\xEB.",
      "sg.wels.where": "Gropa t\xEB thella, porte dhe rreth strukturave.",
      "sg.wels.how": "Pajisje e r\xEBnd\xEB; peshk karrem i ngordhur ose karrem i madh n\xEB fund; fill i fort\xEB.",
      "sg.wels.best": "Net\xEBt e ver\xEBs.",
      "sg.barbe.where": "Rrym\xEB mbi zhavorr; kryesisht n\xEB gryk\xEBderdhje (Obersee).",
      "sg.barbe.how": "Peshkim n\xEB fund; krimb ose djath\xEB.",
      "sg.barbe.best": "Ver\xEB, n\xEB mbr\xEBmje.",
      "sg.sonnenbarsch.where": "Breg i cek\xEBt, i ngroht\xEB dhe me bar\xEBra.",
      "sg.sonnenbarsch.how": "Plut\xEB e vog\xEBl dhe krimb.",
      "sg.sonnenbarsch.best": "Ver\xEB.",
      "sg.present": "Llojet e regjistruara n\xEB k\xEBt\xEB liqen",
      "sg.minor": "Lloje t\xEB tjera t\xEB regjistruara me pak interes p\xEBr peshkatar\xEBt: {list}",
      "sg.noRule": "Asnj\xEB rregull i ve\xE7ant\xEB p\xEBr k\xEBt\xEB lloj n\xEB k\xEBt\xEB burim",
      "sg.rigs": "Montime t\xEB p\xEBrshtatshme",
      "sg.fish": "Peshqit",
      "sg.tackle": "Montimet",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Shad gome n\xEB grep me plumb, i k\xEBrcyer p\xEBrgjat\xEB fundit.",
      "rig.jig.use": "5\u201328 g; shad i vog\xEBl p\xEBr perk\xEBn, i madh p\xEBr sanxharin/mlyshin.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Plumbi n\xEB fund t\xEB fillit, grepi 20\u201360 cm m\xEB lart; karremi dridhet pak mbi fund.",
      "rig.dropshot.use": "Plumb 7\u201320 g, karrem i but\xEB 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Plumb rr\xEBshqit\xEBs, rruaz\xEB dhe rrotullues; filli i gjat\xEB e l\xEB karremin t\xEB lir\xEB.",
      "rig.carolina.use": "10\u201325 g, fill 60\u2013100 cm; i mir\xEB me er\xEB t\xEB fresk\xEBt.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Plumb n\xEB form\xEB plumbi menj\xEBher\xEB para karremit, maja e grepit e fshehur n\xEB karrem; nuk ngec.",
      "rig.texas.use": "7\u201314 g; mes gur\xEBve dhe bar\xEBrave.",
      "rig.spinner.name": "Rrotullues / lug\xEB",
      "rig.spinner.what": "Karrem metalik q\xEB rrotullohet ose l\xEBkundet; t\xEBrheq me dridhje dhe shk\xEBlqim.",
      "rig.spinner.use": "5\u201330 g; t\xEBrheqje e nj\xEBtrajtshme ose me pauza.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Imitim i fort\xEB peshku, pluskues ose zhyt\xEBs; buza cakton thell\xEBsin\xEB.",
      "rig.wobbler.use": "7\u201315 cm; fill \xE7eliku p\xEBr mlyshin.",
      "rig.pose.name": "Plut\xEB",
      "rig.pose.what": "Pluta e mban karremin n\xEB thell\xEBsin\xEB e zgjedhur dhe tregon kafshimin.",
      "rig.pose.use": "Fill i holl\xEB, grep i vog\xEBl; larv\xEB, krimb, buk\xEB, mis\xEBr.",
      "rig.grund.name": "Fund / feeder",
      "rig.grund.what": "Nj\xEB plumb ose ushqyes q\xEBndron n\xEB fund dhe karremi pret aty.",
      "rig.grund.use": "Brem\xEB, krap, burbot, mustak\xEBz; me karrem t\xEBrheq\xEBs.",
      "rig.hegene.name": "Hegene (varg nimfash)",
      "rig.hegene.what": "Disa nimfa t\xEB vogla n\xEB nj\xEB fill, t\xEB l\xEBvizura ngadal\xEB vertikalisht.",
      "rig.hegene.use": "Koregon dhe salvelin; kryesisht nga varka.",
      "rig.koederfisch.name": "Peshk karrem i ngordhur",
      "rig.koederfisch.what": "Peshk karrem i ngordhur me plut\xEB ose n\xEB fund; p\xEBr grabitqar\xEBt.",
      "rig.koederfisch.use": "Mlysh, sanxhar, mustak; fill \xE7eliku (mlyshi).",
      "tg.label": "Peshku i synuar",
      "tg.all": "T\xEB gjith\xEB",
      "why.title": "Pse?",
      "why.best": "Ora m\xEB e mir\xEB p\xEBr {species} n\xEB {time}: ",
      "why.minus": "Kund\xEBr: ",
      "pot.go": "Shko te ky vend",
      "pot.calc": "Duke llogaritur\u2026",
      "rng.wind": "mir\xEB 0\u201315",
      "rng.gust": "mir\xEB < 30",
      "rng.rain": "mir\xEB < 0,5 mm/h",
      "rng.water": "mir\xEB {lo}\u2013{hi} \xB0C",
      "jr.quick": "Regjistrim i shpejt\xEB",
      "jr.quickHint": "Prek nj\xEB lloj \u2014 ora, vendi dhe moti ruhen automatikisht.",
      "jr.edit": "Ndrysho",
      "jr.save": "Ruaj ndryshimet",
      "jr.added": "{species} u ruajt.",
      "jr.details": "Shto detaje",
      "jr.rod": "Kallami",
      "jr.rodNone": "I pazgjedhur",
      "jr.myRods": "Pajisjet e mia",
      "jr.rodAdd": "Shto pajisje",
      "jr.rodName": "Emri (p.sh. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Opsionale: shto pajisjet e tua p\xEBr t\xEB par\xEB cili kallam kapi \xE7far\xEB.",
      "jr.photoRemove": "Hiq foton",
      "jr.empty": "Ende pa regjistrime. Prek nj\xEB lloj m\xEB lart p\xEBr t\xEB regjistruar peshkun e par\xEB.",
      "jr.byRod": "Sipas kallamit",
      "hl.ok": "Kontrolli i t\xEB dh\xEBnave: t\xEB {n} kontrollet kaluan",
      "hl.warn": "Kontrolli i t\xEB dh\xEBnave: {n} paralajm\xEBrim(e) \u2014 p\xEBrdor me kujdes vlerat p\xEBrkat\xEBse",
      "hl.what": "Sa her\xEB q\xEB vijn\xEB t\xEB dh\xEBna, vlerat kontrollohen p\xEBr intervale t\xEB besueshme, aktualitet dhe p\xEBrputhje mes parashikimit dhe matjes; vlerat e pavlefshme hidhen posht\xEB. Serveri b\xEBn t\xEB nj\xEBjtin kontroll \xE7do or\xEB.",
      "hl.device": "Kontrolle n\xEB k\xEBt\xEB pajisje",
      "hl.server": "Kontrolli i serverit",
      "hl.serverNA": "Ende nuk ka kontroll serveri.",
      "hl.title": "Kontrolli i t\xEB dh\xEBnave",
      "fd.gustFeel": "Shp\xEBrthime {v} km/h \u2014 filli p\xEBrkulet, kafshimet ndihen keq.",
      "fd.waves.high": "Val\xEB t\xEB vler\xEBsuara ~{cm} cm ({km} km uj\xEB i hapur) \u2014 e v\xEBshtir\xEB nga bregu me pajisje t\xEB leht\xEB.",
      "fd.onshoreNeutral": "Er\xEB drejt bregut; avantazhi zhduket kur rriten val\xEBt.",
      "jr.blank": "Sot pa peshk",
      "jr.blankHours": "Sa or\xEB?",
      "jr.blankSaved": "Dalja pa peshk u ruajt ({h} or\xEB).",
      "jr.blankWhy": "Regjistro edhe dit\xEBt pa peshk: aplikacioni m\xEBson cilat kushte nuk funksionuan.",
      "jr.official": "Ky ditar ruhet vet\xEBm n\xEB k\xEBt\xEB pajisje dhe nuk z\xEBvend\xEBson statistik\xEBn zyrtare t\xEB kapjeve t\xEB kantonit. N\xEBse kantoni k\xEBrkon raportim t\xEB kapjeve, b\xEBje edhe n\xEB rrug\xEBn zyrtare.",
      "jr.officialApp": "Aplikacioni zyrtar i kantonit",
      "jr.noFish": "Pa peshk",
      "jr.hours": "{h} or\xEB",
      "m.layerOsm": "Skela dhe vende peshkimi (OSM)",
      "m.osmFishing": "Vend peshkimi (OSM)",
      "m.osmPier": "Skel\xEB (OSM)",
      "m.outsideCH": "Kjo pik\xEB duket se \xEBsht\xEB jasht\xEB Zvicr\xEBs.",
      "m.autoName": "Bregu i {lake}",
      "m.geoDenied": "Qasja te vendndodhja u refuzua. iPhone: Cil\xEBsimet \u203A Privat\xEBsia \u203A Sh\xEBrbimet e vendndodhjes \u203A Safari \u203A \xABGjat\xEB p\xEBrdorimit t\xEB aplikacionit\xBB.",
      "m.searchPh": "K\xEBrko vend ose liqen (p.sh. Spiez, Thunersee)",
      "m.noResult": "Asnj\xEB rezultat.",
      "m.canton": "Kantoni {c}",
      "m.depthHere": "thell\xEBsia (swissBATHY3D)",
      "m.noDepthHere": "nuk ka matje k\xEBtu (tok\xEB ose m\xEB pak se 5 m)",
      "m.onWater": "Kjo pik\xEB \xEBsht\xEB n\xEB liqen, {m} m nga bregu. Kur ruhet, zhvendoset te bregu m\xEB i af\xEBrt.",
      "m.addedSnapped": "U shtua dhe u zgjodh. Pika u zhvendos te bregu m\xEB i af\xEBrt ({m} m).",
      "m.noDepthShort": "pa hart\xEB thell\xEBsie",
      "m.resolving": "Duke kontrolluar burimet e t\xEB dh\xEBnave p\xEBr k\xEBt\xEB pik\xEB\u2026",
      "m.notLake": "Kjo pik\xEB nuk \xEBsht\xEB brenda 600 m nga nj\xEB liqen. Parashikimi i motit funksionon; uji, thell\xEBsia dhe rregullat nuk disponohen k\xEBtu (lumenjt\xEB ende nuk mb\xEBshteten).",
      "m.hintCH": "Prek hart\xEBn, k\xEBrko nj\xEB vend ose p\xEBrdor vendndodhjen t\xEBnde. Mund t\xEB ruash vende kudo n\xEB Zvic\xEBr; \xE7do vend tregon cilat t\xEB dh\xEBna disponohen.",
      "m.aboutCH": "Konturet e liqeneve: BAFU/swisstopo VECTOR25. Thell\xEBsia: swisstopo swissBATHY3D (22 liqene t\xEB matur, vet\xEBm n\xEBn ~5 m). Temperatura e ujit: Eawag Alplakes (model 3D ose 1D). Niveli: BAFU. Era e matur: stacioni m\xEB i af\xEBrt i MeteoSwiss.",
      "m.osmNote": "Pikat portokalli jan\xEB t\xEB dh\xEBna t\xEB komunitetit OpenStreetMap (skela, vende peshkimi). Qasja dhe leja e peshkimit nuk jan\xEB verifikuar \u2014 kontrollo n\xEB vend.",
      "rg.lake": "Liqeni",
      "rg.max": "thell\xEBsia maks. {m} m",
      "rg.noLake": "Nuk ka liqen af\xEBr",
      "rg.forecast": "Parashikimi i motit",
      "rg.forecastV": "MeteoSwiss ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Era e matur",
      "rg.windV": "Stacioni {name} \xB7 {km} km",
      "rg.windNone": "Asnj\xEB stacion brenda 30 km \u2014 vet\xEBm parashikim",
      "rg.water": "Temperatura e ujit",
      "rg.water3d": "Modeli 3D i Eawag (p\xEBr k\xEBt\xEB pik\xEB)",
      "rg.water1d": "Modeli 1D i Eawag (mesatarja e liqenit)",
      "rg.waterNone": "Asnj\xEB model p\xEBr k\xEBt\xEB liqen",
      "rg.level": "Niveli i ujit",
      "rg.levelV": "Matje BAFU \xB7 {name}",
      "rg.levelNominal": "Nuk matet \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Harta e thell\xEBsis\xEB",
      "rg.depthYes": "swissBATHY3D n\xEB dispozicion",
      "rg.depthNo": "Nuk ka thell\xEBsi t\xEB matur p\xEBr k\xEBt\xEB pik\xEB",
      "rg.shore": "Drejtimi i bregut",
      "rg.shoreV": "shikon liqenin n\xEB {deg}\xB0 (sipas konturit)",
      "rg.rules": "Rregullat e peshkimit",
      "rg.rulesYes": "Kontrolluar n\xEB burim ({stand})",
      "rg.rulesNo": "Ende t\xEB paverifikuara n\xEB aplikacion \u2014 ndiq rregullat e kantonit",
      "bs.title": "Vendet m\xEB t\xEB mira nga bregu n\xEB k\xEBt\xEB liqen",
      "bs.pier": "Skel\xEB",
      "bs.shore": "Bregu i {lake}",
      "bs.shoreShort": "Breg",
      "bs.depth": "{d} m brenda hedhjes",
      "bs.faces": "shikon nga {dir}",
      "bs.none": "P\xEBr k\xEBt\xEB or\xEB nuk u gjet asnj\xEB vend i p\xEBrshtatsh\xEBm nga bregu.",
      "bs.note": "Llogaritur p\xEBr or\xEBn e zgjedhur: drejtimi i bregut dhe rruga e er\xEBs mbi liqen (val\xEBt) sipas konturit, thell\xEBsia swissBATHY3D kur ka, parashikimi i motit. Skelat vijn\xEB nga OpenStreetMap. Qasja, toka private, zonat e mbrojtura dhe leja p\xEBr t\xEB peshkuar nga skelat nuk jan\xEB verifikuar \u2014 kontrollo n\xEB vend.",
      "cp.0": "veri",
      "cp.1": "verilindje",
      "cp.2": "lindje",
      "cp.3": "juglindje",
      "cp.4": "jug",
      "cp.5": "jugper\xEBndim",
      "cp.6": "per\xEBndim",
      "cp.7": "veriper\xEBndim",
      "lr.conflict": "Burimet kund\xEBrshtohen",
      "lr.closedNow": "Tani periudh\xEB ndalimi",
      "lr.noMin": "pa mas\xEB minimale",
      "lr.noClosed": "pa periudh\xEB ndalimi",
      "lr.perDay": "{n} n\xEB dit\xEB",
      "lr.noLimit": "pa kufi ditor",
      "lr.source": "Burimi zyrtar",
      "lr.notes": "Sh\xEBnimet e burimit (teksti origjinal)",
      "lr.notesHint": "Citime nga teksti zyrtar dhe sh\xEBnime k\xEBrkimi; pjes\xEBrisht n\xEB gjermanisht/anglisht, t\xEB pap\xEBrkthyera.",
      "lr.hAny": "Burimi nuk vendos kufi orari",
      "lr.hWindow": "Lejohet {s1}\u2013{s2} me or\xEBn verore \xB7 {w1}\u2013{w2} me or\xEBn dim\xEBrore",
      "lr.hSun": "Nga {b} min para lindjes deri {a} min pas per\xEBndimit t\xEB diellit",
      "lr.hSun0": "Nga lindja deri n\xEB per\xEBndimin e diellit",
      "lr.hBan": "{f}\u2013{to}: ndalohet {a}\u2013{b}",
      "lr.hBanAll": "Gjith\xEB vitin: ndalohet {a}\u2013{b}",
      "lr.hours": "Oraret",
      "lr.hoursNA": "N\xEB burim nuk u gjet rregull orari p\xEBr k\xEBt\xEB liqen.",
      "lr.hoursApp": "aplikacioni i sh\xEBnon k\xEBto or\xEB si \xABe palejuar\xBB",
      "lr.free": "Breg pa patent\xEB",
      "lr.freeYes": "E lir\xEB (me kushte)",
      "lr.freeNo": "K\xEBrkohet patent\xEB",
      "lr.freeNA": "E paverifikuar",
      "lr.patent": "Patenta",
      "lr.buy": "Faqja zyrtare e shitjes",
      "lr.sanaYes": "I detyruesh\xEBm",
      "lr.sanaNo": "Jo i detyruesh\xEBm",
      "lr.sanaNA": "Varet nga patenta / e paverifikuar",
      "lr.gear": "Rregullat e pajisjeve",
      "lr.open": "Pika t\xEB hapura ({n})",
      "lr.sources": "Burimet ({n})",
      "lr.disclaimer": "Vlera t\xEB marra nga tekste zyrtare dhe t\xEB treguara me burimin (k\xEBrkim m\xEB 04.11.2026). Gjithmon\xEB vlen teksti aktual i kantonit; zonat e mbrojtura dhe t\xEB ndaluara (hartat) nuk p\xEBrfshihen k\xEBtu.",
      "lr.notInApp": "Rregullat p\xEBr {lake} ende nuk jan\xEB verifikuar n\xEB aplikacion. Lexo faqen e peshkimit t\xEB kantonit para se t\xEB peshkosh.",
      "lr.noLakeHere": "Vendi i zgjedhur nuk \xEBsht\xEB n\xEB liqen.",
      "lr.federal": "Baza federale (gjith\xEB Zvicra)",
      "lr.federalText": "VBGF: ngjala (Aal) dhe Nase nuk lejohen t\xEB kapen. D\xEBshmia e aft\xEBsis\xEB SaNa e detyrueshme p\xEBr patentat vjetore. Peshq karrem t\xEB gjall\xEB vet\xEBm aty ku kantoni lejon; grepa me gjemb vet\xEBm p\xEBr mbajt\xEBsit e SaNa dhe vet\xEBm aty ku kantoni lejon. Masat minimale: trofta 35 cm (liqene t\xEB m\xEBdha n\xEBn 800 m, gjetk\xEB 22), salvelini 22, koregoni 25, hiri 28 cm \u2014 kantonet mund t\xEB jen\xEB m\xEB t\xEB rrepta.",
      "leg.lakeNoneCH": "Nuk ka rregulla t\xEB verifikuara n\xEB aplikacion p\xEBr k\xEBt\xEB vend \u2014 ndiq rregullat e kantonit.",
      "sg.presentSrc": "Llojet e regjistruara n\xEB k\xEBt\xEB liqen ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Lista e llojeve t\xEB k\xEBtij liqeni nuk \xEBsht\xEB verifikuar. Tregohen llojet e p\xEBrmendura n\xEB rregullat e kantonit \u2014 kjo nuk do t\xEB thot\xEB q\xEB jetojn\xEB n\xEB liqen.",
      "sg.notCaught": "nuk u kap n\xEB anketim",
      "sg.rulesFrom": "Rregullat: {lake} ({stand}). Detaje dhe burime: {path}.",
      "w.title": "Dije kur kafshon peshku.",
      "w.lead": "Vler\xEBsim or\xEB pas ore p\xEBr bregun t\xEBnd n\xEB Zvic\xEBr \u2014 t\xEB dh\xEBna zyrtare, me burime.",
      "w.b1": "Pjes\xEBt e dit\xEBs: era, shp\xEBrthimet, val\xEBt, shiu, drita dhe presioni vler\xEBsohen bashk\xEB",
      "w.b2": "Matjet: stacioni m\xEB i af\xEBrt i MeteoSwiss, niveli BAFU, temperatura e ujit Eawag",
      "w.b3": "Harta e thell\xEBsis\xEB (swissBATHY3D) dhe vendet m\xEB t\xEB mira nga bregu",
      "w.b4": "Rregulla me burim zyrtar p\xEBr 36 liqene; \xE7do gj\xEB e paverifikuar sh\xEBnohet qart\xEB",
      "w.gps": "P\xEBrdor vendndodhjen time",
      "w.map": "Zgjidh n\xEB hart\xEB ose me em\xEBr",
      "w.skip": "Vazhdo me vendin shembull (Au, liqeni i Cyrihut)",
      "w.noLakeNear": "Asnj\xEB liqen brenda 600 m. Zgjidh nj\xEB breg n\xEB hart\xEB.",
      "w.honest": "Pik\xEBt e kafshimit jan\xEB vler\xEBsim, jo garanci. Gjithmon\xEB vlejn\xEB rregullat aktuale t\xEB kantonit.",
      "d.noteNoLake": "Kjo pik\xEB nuk \xEBsht\xEB n\xEB bregun e nj\xEB liqeni: vlen vet\xEBm parashikimi i motit.",
      "d.noteNoRules": "{lake}: rregullat dhe lista e llojeve nuk jan\xEB verifikuar n\xEB aplikacion. Pik\xEBt p\xEBrdorin motin dhe drejtimin e bregut; lloje t\xEB supozuara perka/mlyshi.",
      "d.noteNoSpecies": "{lake}: teksti zyrtar nuk ka rregulla sipas llojit dhe lista e llojeve nuk \xEBsht\xEB verifikuar. Pik\xEBt llogariten duke supozuar perk\xEB/mlysh.",
      "d.noteSpecies": "Lista e llojeve t\xEB k\xEBtij liqeni nuk bazohet n\xEB anketim (lloje nga rregullat e kantonit).",
      "d.dayOver": "Sot nuk ka m\xEB or\xEB t\xEB lejuara",
      "d.dayClosed": "Asnj\xEB or\xEB e lejuar k\xEBt\xEB dit\xEB",
      "dayT.window": "Nj\xEB dritare e shkurt\xEBr e mir\xEB",
      "rng.rainMax": "maks. {max} mm/h",
      "lr.oldText": "Sh\xEBnim: teksti zyrtar m\xEB i ri i gjetur \xEBsht\xEB {stand} (para 2024). Mund t\xEB ket\xEB version m\xEB t\xEB ri \u2014 kontrollo me kantonin.",
      "set.theme": "Tema e ngjyrave",
      "th.alpine": "M\xEBngjes alpin",
      "th.lagoon": "Laguna",
      "th.sunset": "Per\xEBndim dielli",
      "th.glacier": "Akullnaja",
      "th.classic": "Klasik",
      "set.title": "Cil\xEBsimet",
      "nav.go": "Udh\xEBzime",
      "tr.title": "Presioni dhe era \xB7 3 dit\xEB",
      "tr.hint": "Prek ose rr\xEBshqit mbi grafik p\xEBr t\xEB par\xEB vlerat.",
      "set.lang": "Gjuha",
      "rules.protected": "I mbrojtur",
      "t.length": "Gjat\xEBsia",
      "t.cast": "Pesha e hedhjes",
      "t.suits": "I p\xEBrshtatsh\xEBm p\xEBr: {list}",
      "t.note": "Mos e tejkalo pesh\xEBn maksimale t\xEB hedhjes; p\xEBr mlyshin p\xEBrdor gjithmon\xEB fill \xE7eliku.",
      "v.title": "Kontrolli i parashikimit (kundrejt matjes n\xEB W\xE4denswil)",
      "v.loading": "Duke u ngarkuar\u2026",
      "v.err": "T\xEB dh\xEBnat e kontrollit nuk disponohen: {e}",
      "v.empty": "Ende jo mjaft t\xEB dh\xEBna ({s} parashikime, {o} matje). T\xEB dh\xEBnat mblidhen \xE7do or\xEB.",
      "v.model": "Modeli",
      "v.lead": "Paraprakisht",
      "v.mae": "Gabimi mesatar",
      "v.bias": "Anshm\xEBria",
      "v.dir": "Gabimi i drejtimit",
      "v.note": "Gabimi = parashikimi \u2212 matja (km/h). Gabimi i drejtimit \xEBsht\xEB rrethor; or\xEBt n\xEBn 3,6 km/h p\xEBrjashtohen. Stacioni n\xEB tok\xEB nuk p\xEBrfaq\xEBson sakt\xEBsisht portin.",
      "lead.0": "0\u20136 or\xEB",
      "lead.1": "6\u201312 or\xEB",
      "lead.2": "12\u201324 or\xEB",
      "lead.3": "24\u201348 or\xEB",
      "lead.4": "48+ or\xEB",
      "s.title": "Burimet e t\xEB dh\xEBnave",
      "s.labels": "\xC7do vler\xEB tregon prejardhjen: Matur \xB7 Parashikim \xB7 Model \xB7 Llogaritur \xB7 Rregull praktik \xB7 Historik \xB7 Pa t\xEB dh\xEBna. T\xEB dh\xEBnat q\xEB mungojn\xEB nuk shpiken kurr\xEB.",
      "s.version": "Versioni {v} \xB7 build {d}",
      "moon.0": "H\xEBn\xEB e re",
      "moon.1": "Drap\xEBr n\xEB rritje",
      "moon.2": "\xC7erek i par\xEB",
      "moon.3": "H\xEBn\xEB n\xEB rritje",
      "moon.4": "H\xEBn\xEB e plot\xEB",
      "moon.5": "H\xEBn\xEB n\xEB zbritje",
      "moon.6": "\xC7erek i fundit",
      "moon.7": "Drap\xEBr n\xEB zbritje",
      "rod.bigl": "Karbon Toray 40T \xB7 makin\xEB 2000, frenim 6 kg, 5+1 kushineta \xB7 fill i thurur 8 fije 0,14 mm",
      "rod.wxm": "Karbon 30T + 24T, veprim moderate fast \xB7 10 unaza Seaguide \xB7 makin\xEB 4000, frenim 9 kg, 5,2:1",
      "rod.biglFor": "Jig p\xEBr perk\xEB, drop shot, Carolina, Texas, jig i leht\xEB p\xEBr sanxhar",
      "rod.wxmFor": "Jig t\xEB r\xEBnd\xEB, sanxhar, karreme p\xEBr mlysh (me fill \xE7eliku)",
      "ta.title": "Synimi: {species}",
      "ta.compare": "P\xEBr cilin peshk sot?",
      "ta.compareNote": "Prek \u2192 analiz\xEB e detajuar p\xEBr at\xEB peshk. Pik\xEBt jan\xEB rregull praktik.",
      "ta.noWindow": "asnj\xEB dritare qart\xEBsisht e mir\xEB",
      "ta.verdict": "Vler\xEBsimi",
      "ta.peak": "m\xEB mir\xEB n\xEB {time} ({s})",
      "ta.when": "Or\xEBt e mira",
      "ta.depth": "Thell\xEBsia",
      "ta.depthV": "n\xEB k\xEBt\xEB stin\xEB zakonisht {a}\u2013{b} m dit\xEBn, {c}\u2013{d} m n\xEB agim/muzg",
      "ta.reachOk": "k\xEBtu arrihen ~{d} m brenda hedhjes",
      "ta.reachNo": "k\xEBtu vet\xEBm ~{d} m brenda hedhjes \u2014 zgjidh breg/skel\xEB m\xEB t\xEB thell\xEB",
      "ta.reachNA": "thell\xEBsia e k\xEBsaj pike nuk \xEBsht\xEB matur",
      "ta.waterIn": "n\xEB intervalin e preferuar ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "n\xEBn intervalin e preferuar ({lo}\u2013{hi} \xB0C) \u2014 t\xEBrhiq ngadal\xEB",
      "ta.waterWarm": "mbi intervalin e preferuar ({lo}\u2013{hi} \xB0C) \u2014 peshko m\xEB thell\xEB",
      "ta.legal": "Rregulli",
      "ta.note": "Intervalet e thell\xEBsis\xEB dhe temperatur\xEBs jan\xEB p\xEBrvoj\xEB e p\xEBrgjithshme peshkimi (rregull praktik), jo t\xEB matura p\xEBr k\xEBt\xEB liqen.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "Shad 5\u20137 cm, kok\xEB jig 5\u201312 g, grep #2\u20131/0",
      "techR.e-jig": "L\xEBre t\xEB prek\xEB fundin, 1\u20132 k\xEBrcime t\xEB shkurtra, s\xEBrish n\xEB fund; shumica e kafshimeve vijn\xEB gjat\xEB r\xEBnies.",
      "techW.e-jig": "Metoda p\xEBr \xE7do stin\xEB; gur\xEB, shkall\xEB dhe buz\xEB t\xEB pjerr\xEBta.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Plumb 7\u201314 g posht\xEB, grep #4\u2013#1 20\u201350 cm mbi t\xEB, karrem i holl\xEB 5\u20138 cm",
      "techR.e-dropshot": "Plumbi n\xEB fund; dridhe karremin n\xEB vend, t\xEBrhiq pak cm, pauza t\xEB gjata.",
      "techW.e-dropshot": "Uj\xEB i ftoht\xEB dhe pika t\xEB thella e t\xEB qeta; nd\xEBr m\xEB t\xEB mirat p\xEBr perk\xEBn n\xEB dim\xEBr.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "Plumb rr\xEBshqit\xEBs 10\u201320 g + rruaz\xEB + rrotullues, fije fluorokarbon 60\u2013100 cm, karrem 5\u20137 cm",
      "techR.e-carolina": "T\xEBrhiqe ngadal\xEB n\xEBp\xEBr fund me pauza; karremi lundron pas plumbit.",
      "techW.e-carolina": "N\xEB er\xEB dhe p\xEBr t\xEB k\xEBrkuar funde t\xEB gjera e t\xEB sheshta.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "Plumb n\xEB form\xEB plumbi 7\u201314 g, grep offset i fshehur n\xEB karrem (pa ngecje)",
      "techR.e-texas": "K\xEBrcime t\xEB shkurtra mes gur\xEBve dhe barit, mbi pengesat.",
      "techW.e-texas": "Ver\xEB dhe vjesht\xEB, zona t\xEB cek\xEBta me bar dhe gur\xEB.",
      "tech.e-spinner": "Spinner / lug\xEB e vog\xEBl",
      "techS.e-spinner": "Spinner madh\xEBsia 1\u20133 ose lug\xEB 5\u201312 g",
      "techR.e-spinner": "Mbledhje e rregullt me ndryshim shpejt\xEBsie; fleta duhet t\xEB rrotullohet.",
      "techW.e-spinner": "Perk\xEB aktive n\xEB uj\xEB t\xEB ngroht\xEB; breg i cek\xEBt, m\xEBngjes dhe mbr\xEBmje.",
      "tech.e-crank": "Crankbait i vog\xEBl",
      "techS.e-crank": "Crankbait 4\u20137 cm me zhytje t\xEB cek\xEBt ose mesatare",
      "techR.e-crank": "Mbledhje e rregullt, prek gur\xEBt, pauza t\xEB shkurtra.",
      "techW.e-crank": "Uj\xEB i ngroht\xEB, zona t\xEB cek\xEBta dhe buz\xEB.",
      "tech.e-pose": "Pluskues + krimb",
      "techS.e-pose": "Pluskues i holl\xEB (pesha e hedhjes 7\u201312 g), grep #8\u2013#12, krimb ose larva pak mbi fund",
      "techR.e-pose": "L\xEBre karremin t\xEB qet\xEB; kur pluskuesi zhytet, prit disa sekonda, pastaj t\xEBrhiq.",
      "techW.e-pose": "Karrem natyral; punon edhe n\xEB uj\xEB t\xEB ftoht\xEB dhe mot t\xEB qet\xEB.",
      "tech.z-jig": "Jig (sudak)",
      "techS.z-jig": "Shad 10\u201312 cm, kok\xEB jig 14\u201328 g",
      "techR.z-jig": "Hap pas hapi me kontakt n\xEB fund: 2 rrotullime mulinele, l\xEBre t\xEB bjer\xEB; kafshimet vijn\xEB gjat\xEB r\xEBnies.",
      "techW.z-jig": "Buz\xEB t\xEB thella, mbr\xEBmje dhe nat\xEB; koha m\xEB e mir\xEB vjeshta.",
      "tech.z-dropshot": "Drop shot (sudak)",
      "techS.z-dropshot": "Plumb 10\u201320 g, grep #1\u20132/0, karrem i holl\xEB 7\u201310 cm, fije 30\u201360 cm",
      "techR.z-dropshot": "L\xEBvize shum\xEB ngadal\xEB n\xEB vend, pauza t\xEB gjata.",
      "techW.z-dropshot": "Uj\xEB i ftoht\xEB, sudak q\xEB q\xEBndron thell\xEB gjat\xEB dit\xEBs.",
      "tech.z-wobbler": "Wobbler i holl\xEB (nat\xEB)",
      "techS.z-wobbler": "Wobbler i holl\xEB 9\u201313 cm me zhytje t\xEB cek\xEBt",
      "techR.z-wobbler": "Mbledhje shum\xEB e ngadalt\xEB dhe e rregullt p\xEBrgjat\xEB bregut t\xEB cek\xEBt.",
      "techW.z-wobbler": "Nat\xEBn dhe n\xEB muzg sudaku del n\xEB t\xEB cek\xEBt; stina e ngroht\xEB.",
      "tech.z-deadbait": "Peshk i ngordhur (fund)",
      "techS.z-deadbait": "Peshk karrem i ngordhur, plumb rr\xEBshqit\xEBs 15\u201330 g, fije fluorokarbon, grep #1\u20132/0",
      "techR.z-deadbait": "L\xEBre n\xEB fund me fije t\xEB lir\xEB; te kafshimi jep disa sekonda.",
      "techW.z-deadbait": "Mbr\xEBmje dhe nat\xEB, uj\xEB i ftoht\xEB; rregullat p\xEBr peshkun karrem ndryshojn\xEB sipas liqenit.",
      "tech.h-shad": "Shad i madh (mlysh)",
      "techS.h-shad": "Shad 10\u201318 cm, kok\xEB jig 15\u201330 g, fije \xE7eliku",
      "techR.h-shad": "Me kontakt n\xEB fund ose val\xEBzuar n\xEB uj\xEB mesatar, me pauza.",
      "techW.h-shad": "Vjesht\xEB dhe dim\xEBr, buz\xEB m\xEB t\xEB thella.",
      "tech.h-spinner": "Spinner / lug\xEB (mlysh)",
      "techS.h-spinner": "Spinner i madh madh\xEBsia 4\u20135 ose lug\xEB 15\u201330 g, fije \xE7eliku",
      "techR.h-spinner": "I rregullt p\xEBrgjat\xEB buz\xEBs s\xEB barit, me t\xEBrheqje her\xEB pas here.",
      "techW.h-spinner": "Stina e ngroht\xEB, breg i cek\xEBt me bar.",
      "tech.h-jerk": "Jerkbait / wobbler",
      "techS.h-jerk": "Jerkbait ose wobbler 10\u201315 cm, fije \xE7eliku",
      "techR.h-jerk": "T\xEBrheqje ritmike dhe pauza; shumica e kafshimeve vijn\xEB n\xEB pauz\xEB.",
      "techW.h-jerk": "Fund pranvere dhe vjesht\xEB, buz\xEB t\xEB cek\xEBta.",
      "tech.h-deadbait": "Peshk i ngordhur (pluskues)",
      "techS.h-deadbait": "Peshk karrem i ngordhur n\xEBn pluskues, fije \xE7eliku, sistem me grepa treshe",
      "techR.h-deadbait": "L\xEBre n\xEB buz\xEB t\xEB barit; kur pluskuesi ik\xEBn, prit pak, pastaj t\xEBrhiq.",
      "techW.h-deadbait": "Uj\xEB i ftoht\xEB dhe dim\xEBr; rregullat p\xEBr peshkun karrem ndryshojn\xEB sipas liqenit.",
      "tk.r.tooShallow": "Vet\xEBm ~{d} m brenda hedhjes: kjo metod\xEB k\xEBrkon t\xEB pakt\xEBn {need} m.",
      "tk.r.deepShallowLure": "~{d} m thell\xEB: ky karrem i cek\xEBt punon vet\xEBm n\xEB buz\xEB.",
      "tk.r.deepGood": "~{d} m thell\xEBsi brenda hedhjes: e mir\xEB p\xEBr metod\xEB n\xEB fund.",
      "tk.r.coldSlow": "Uji {t} \xB0C: peshqit jan\xEB t\xEB ngadalt\xEB, prezantimi i ngadalt\xEB ka avantazh.",
      "tk.r.coldFast": "Uji {t} \xB0C: karremat e shpejt\xEB jan\xEB t\xEB dob\xEBt n\xEB uj\xEB t\xEB ftoht\xEB.",
      "tk.r.coolSlow": "Uji {t} \xB0C: prezantimi i ngadalt\xEB pak m\xEB i mir\xEB.",
      "tk.r.coolFast": "Uji {t} \xB0C: pak i ftoht\xEB p\xEBr karrema t\xEB shpejt\xEB.",
      "tk.r.warmFast": "Uji {t} \xB0C: peshqit aktiv\xEB, karremat e shpejt\xEB punojn\xEB.",
      "tk.r.warmSlow": "Uji {t} \xB0C: prezantimi shum\xEB i ngadalt\xEB m\xEB pak i nevojsh\xEBm n\xEB uj\xEB t\xEB ngroht\xEB.",
      "tk.r.noTemp": "Temperatura e ujit e panjohur: nuk u vler\xEBsua.",
      "tk.r.windHard": "Era {w} km/h: kontrolli i fijes i v\xEBshtir\xEB me k\xEBt\xEB metod\xEB.",
      "tk.r.windGood": "Era {w} km/h: nj\xEB metod\xEB e r\xEBnd\xEB n\xEB fund p\xEBrballon mir\xEB er\xEBn.",
      "tk.r.calmFinesse": "Qet\xEBsi: ideale p\xEBr prezantim t\xEB holl\xEB.",
      "tk.r.nightMethod": "Err\xEBsir\xEB: kjo \xEBsht\xEB metod\xEB nate.",
      "tk.r.nightOnly": "Dit\xEBn: kjo metod\xEB punon n\xEB err\xEBsir\xEB.",
      "tk.r.lightBad": "E dob\xEBt n\xEB k\xEBt\xEB drit\xEB: karremat pamor\xEB nat\xEBn ndihmojn\xEB pak.",
      "tk.r.lowLight": "Pak drit\xEB: koh\xEB e mir\xEB p\xEBr karrema n\xEB l\xEBvizje.",
      "tk.r.season": "Metod\xEB e njohur dhe efektive n\xEB k\xEBt\xEB stin\xEB.",
      "tk.r.baitRule": "Peshk karrem: i gjalli \xEBsht\xEB i ndaluar n\xEB shum\xEB liqene dhe i ngordhuri \xEBsht\xEB gjithashtu i rregulluar; kontrollo rregullat e liqenit.",
      "tk.alts": "Metoda t\xEB tjera t\xEB p\xEBrshtatshme",
      "bd.all": "Shfaq t\xEB {n} arritjet",
      "cm.todayOne": "1 kapje sot",
      "cm.foryou": "P\xEBr ty",
      "cm.todayT": "Ku po kapin tani?",
      "cm.todayN": "{n} kapje sot",
      "cm.question": "Pyetje",
      "cm.answer": "P\xEBrgjigju",
      "cm.reply": "P\xEBrgjigju",
      "cm.replyingTo": "P\xEBrgjigje p\xEBr {name}",
      "cm.kindCatch": "Kapje",
      "cm.kindQ": "Pyet t\xEB gjith\xEB",
      "cm.qLabel": "Pyetja jote",
      "cm.qPh": "p.sh. \xC7far\xEB funksionon tani p\xEBr levrekun n\xEB {lake}?",
      "cm.qSend": "Pyet",
      "cm.qShort": "Shkruaje pyetjen pak m\xEB qart\xEB (min. 8 shenja).",
      "cm.act.reply": "{name} t\xEB u p\xEBrgjigj:",
      "cm.act.mention": "{name} t\xEB p\xEBrmendi:",
      "cm.act.post": "{name} ndau nj\xEB kapje",
      "n.social": "Komuniteti: Petri Heil, komente, ndjek\xEBs (maks. 2 n\xEB dit\xEB)",
      "push.s.title": "Komuniteti Bisszyt",
      "push.s.likes": "{n}\xD7 Petri Heil p\xEBr kapjen t\xEBnde",
      "push.s.comments": "{n} komente t\xEB reja",
      "push.s.follows": "{n} ndjek\xEBs t\xEB rinj",
      "push.s.post1": "{name} ndau nj\xEB kapje",
      "push.s.posts": "{n} kapje t\xEB reja nga ata q\xEB ndjek",
      "bd.title": "Arritje ({n}/{all})",
      "bd.records": "Rekordet e tua",
      "bd.patterns": "Modelet e tua",
      "bd.first": "Kapja e par\xEB",
      "bd.first.d": "Petri Heil \u2013 fillimi!",
      "bd.fish10": "10 peshq",
      "bd.fish10.d": "Dyshifror.",
      "bd.fish50": "50 peshq",
      "bd.fish50.d": "Peshkatar bregu me p\xEBrvoj\xEB.",
      "bd.species3": "3 lloje",
      "bd.species3.d": "I gjithansh\xEBm.",
      "bd.species5": "5 lloje",
      "bd.species5.d": "Koleksionist llojesh.",
      "bd.days10": "10 dit\xEB peshkimi",
      "bd.days10.d": "K\xEBmb\xEBngulja shp\xEBrblehet.",
      "bd.days30": "30 dit\xEB peshkimi",
      "bd.days30.d": "Liqeni t\xEB njeh.",
      "bd.early": "Zgjohet her\xEBt",
      "bd.early.d": "Kapje para or\xEBs 7.",
      "bd.late": "Peshkatar i mbr\xEBmjes",
      "bd.late.d": "Kapje pas or\xEBs 20.",
      "bd.bigEgli": "Levrek 30 cm+",
      "bd.bigEgli.d": "Nj\xEB ekzemplar!",
      "bd.bigHecht": "Mlysh 70 cm+",
      "bd.bigHecht.d": "Respekt!",
      "bd.bigZander": "Sudak 60 cm+",
      "bd.bigZander.d": "Mjesht\xEBr i syrit prej xhami.",
      "bd.honest": "Ditar i ndersh\xEBm",
      "bd.honest.d": "5 dit\xEB pa kapje t\xEB sh\xEBnuara \u2013 k\xEBshtu m\xEBson m\xEB shum\xEB aplikacioni.",
      "bd.photos": "Fotograf",
      "bd.photos.d": "5 kapje me foto.",
      "bite.more": "M\xEB shum\xEB: pse, alternativa, rregulla",
      "cm.postGone": "Ky postim nuk \xEBsht\xEB m\xEB i disponuesh\xEBm.",
      "cm.blocked": "U bllokua \u2013 nuk do ta shoh\xEBsh m\xEB k\xEBt\xEB person.",
      "cm.activity": "Aktiviteti",
      "cm.following": "Q\xEB ndjek",
      "cm.allFish": "T\xEB gjith\xEB peshqit",
      "cm.top": "Kapjet e jav\xEBs",
      "cm.followEmpty": "Ende bosh. Prek nj\xEB profil \u2192 \xABNdiq\xBB p\xEBr t\xEB par\xEB kapjet k\xEBtu.",
      "cm.rulesT": "Rregullat e komunitetit",
      "cm.rule1": "Vet\xEBm foto t\xEB tuat dhe kapje t\xEB v\xEBrteta.",
      "cm.rule2": "Respekt: pa fyerje, urrejtje ose ngacmim \u2013 zero toleranc\xEB.",
      "cm.rule3": "Respekto ndalimet, masat minimale dhe ligjin \u2013 asnj\xEB postim me shkelje.",
      "cm.rule4": "Pa reklama, spam ose t\xEB dh\xEBna private t\xEB t\xEB tjer\xEBve.",
      "cm.rule5": "Raporto me \xAB\xB7\xB7\xB7\xBB: i shqyrtojm\xEB raportimet brenda 24 or\xEBsh dhe heqim p\xEBrmbajtje e llogari q\xEB shkelin rregullat. Mund t\xEB bllokosh k\xEBdo.",
      "cm.rulesOk": "Pranoj",
      "cm.water": "Uj\xEB",
      "cm.air": "Aj\xEBr",
      "cm.wind": "Er\xEB",
      "cm.linkCopied": "Lidhja u kopjua",
      "cm.share": "Ndaj",
      "cm.block": "Blloko",
      "cm.unblock": "Zhblloko",
      "cm.blockedInfo": "E ke bllokuar k\xEBt\xEB person.",
      "cm.offensive": "Pa fyerje t\xEB lutem \u2013 teksti nuk u d\xEBrgua.",
      "cm.catches": "kapje",
      "cm.followers": "ndjek\xEBs",
      "cm.followingN": "ndjek",
      "cm.follow": "Ndiq",
      "cm.unfollow": "Po ndjek \u2713",
      "cm.noActivity": "Ende asgj\xEB. Ndaj nj\xEB kapje \u2013 k\xEBtu shfaqen Petri Heil, komentet dhe ndjek\xEBsit.",
      "cm.act.like": "{name} thot\xEB Petri Heil",
      "cm.act.comment": "{name} komentoi:",
      "cm.act.follow": "{name} filloi t\xEB t\xEB ndjek\xEB",
      "cm.method": "Metoda",
      "cm.condAdd": "Shfaq kushtet",
      "set.support": "Ndihm\xEB & kontakt",
      "set.supportB": "Pyetje, gabime apo problem n\xEB komunitet? Na shkruaj.",
      "sp.Nase": "Nase",
      "sp.Regenbogenforelle": "Regenbogenforelle",
      "sp.Aal": "Ngjala",
      "am.title": "Peshkimi im",
      "am.intro": "Q\xEB \xE7do k\xEBshill\xEB t\xEB t\xEB p\xEBrshtatet: me ose pa patent\xEB, metodat e tua, peshqit e tu, kallamat e tu.",
      "am.open": "P\xEBrshtat peshkimin tim (patenta, metodat, kallamat)",
      "am.permitT": "Patenta",
      "am.permitQ": "N\xEB {lake} peshkoj:",
      "am.patent": "me patent\xEB",
      "am.free": "pa patent\xEB",
      "am.unknown": "nuk e di",
      "am.withPatent": "me patent\xEB",
      "am.withoutPatent": "pa patent\xEB (peshkim i lir\xEB)",
      "am.onlyPatent": "N\xEB {lake} peshkimi lejohet vet\xEBm me patent\xEB (pa peshkim t\xEB lir\xEB p\xEBr t\xEB rriturit).",
      "am.freeUnclear": "Tekstet zyrtare nuk e sqarojn\xEB n\xEBse n\xEB {lake} lejohet peshkimi pa patent\xEB (e paverifikuar). Prandaj llogarisim me patent\xEB.",
      "am.buy": "Bli patent\xEB p\xEBr {lake}",
      "am.f.rods": "m\xEB s\xEB shumti {n} kallam",
      "am.f.barbless": "grep i vet\xEBm pa ther\xEB",
      "am.f.float": "noton i fiksuar i detyruesh\xEBm",
      "am.f.noLures": "pa karrema artificial\xEB (pa silikon, jig, lug\xEB, wobbler)",
      "am.f.luresUnverified": "karrema artificial\xEB: t\xEB parregulluar n\xEB tekstin zyrtar (e paverifikuar) \u2013 pa patent\xEB nuk i rekomandojm\xEB",
      "am.f.noBaitfish": "pa peshq karrem",
      "am.f.flies": "mizat lejohen",
      "am.f.card": "duhet karta falas e peshkimit t\xEB lir\xEB",
      "am.freeRulesHere": "Pa patent\xEB n\xEB {lake}:",
      "am.hidden": "T\xEB fshehura: {n}",
      "am.hiddenFree": "k\xEBtu nuk lejohet pa patent\xEB",
      "am.hiddenUnverified": "e paverifikuar pa patent\xEB",
      "am.noneFree": "Pa patent\xEB n\xEB {lake} nuk mbetet p\xEBr {species} asnj\xEB metod\xEB me siguri e lejuar.",
      "am.noneMethod": "Me metodat q\xEB zgjodhe nuk ka montim t\xEB p\xEBrshtatsh\xEBm p\xEBr {species}.",
      "am.tryEgli": "K\xEBshill\xEB: perkia me karrem natyral (krimb n\xEBn noton) peshkohet pa patent\xEB \u2013 zgjidh perkin\xEB si peshk q\xEBllim lart.",
      "am.yourRod": "I p\xEBrshtatet kallamit t\xEBnd: {rod}",
      "am.methodsT": "Me \xE7far\xEB peshkon?",
      "am.m.natural": "Karrem natyral",
      "am.md.natural": "Krimb, larv\xEB, brum\xEB \u2013 me noton ose n\xEB fund",
      "am.m.soft": "Silikon & jig",
      "am.md.soft": "Kok\xEB plumbi me silikon",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Karrema t\xEB fort\xEB",
      "am.md.hard": "Lug\xEB, wobbler, jerkbait",
      "am.m.deadbait": "Peshk karrem",
      "am.md.deadbait": "peshk karrem i ngordhur (ku lejohet)",
      "am.targetsT": "Peshqit e tu n\xEB {lake}",
      "am.noScore": "P\xEBr k\xEBt\xEB peshk ende nuk llogarisim or\xEBn e kapjes; rregullat vlejn\xEB gjithsesi.",
      "am.rodsT": "Kallamat e mi",
      "am.rodsB": "Me pesh\xEBn e hedhjes Bisszyt t\xEB thot\xEB cilin kallam t\xEB marr\xEBsh sot.",
      "am.from": "nga g",
      "am.to": "deri g",
      "am.private": "Gjith\xE7ka k\xEBtu mbetet n\xEB telefonin t\xEBnd dhe nuk e sheh askush.",
      "tech.e-grund": "Montim n\xEB fund + krimb",
      "techS.e-grund": "Plumb rr\xEBshqit\xEBs 10\u201325 g, fije 50\u201380 cm, grep i vet\xEBm nr. 8\u201310, krimb ose larva n\xEB fund",
      "techR.e-grund": "Prit me fije pak t\xEB tendosur; te prekjet e vogla jep pak fije, pastaj godit.",
      "techW.e-grund": "Karrem natyral n\xEB fund; i mir\xEB me er\xEB dhe uj\xEB t\xEB thell\xEB pran\xEB bregut.",
      "gate.tomorrow": "nes\xEBr",
      "w.start": "Fillojm\xEB",
      "w.step": "Hapi {n} nga 3",
      "w.free": "Pa llogari dhe pa kart\xEB \u2013 thjesht provoje.",
      "w.invited": "Ftesa aktive (kodi {code}): me pages\xEBn e par\xEB merr CHF 5 kredi p\xEBr pajisje.",
      "w.spotT": "Ku peshkon?",
      "w.spotB": "Gjejm\xEB bregun m\xEB t\xEB af\xEBrt dhe llogarisim menj\xEBher\xEB me t\xEB dh\xEBnat e drejtp\xEBrdrejta prej andej.",
      "w.fishT": "\xC7far\xEB peshkon?",
      "w.fishB": "T\xEB tregojm\xEB fillimisht oraret dhe montimet p\xEBr k\xEBt\xEB peshk. Mund ta ndryshosh kur t\xEB duash.",
      "w.fishAll": "Gjith\xE7ka q\xEB kap",
      "w.nameL": "Si t\xEB t\xEB th\xEBrrasim? (opsionale)",
      "w.namePh": "Emri",
      "w.go": "Trego or\xEBn time t\xEB kapjes",
      "w.nameWhy": "Vet\xEBm emri yt, q\xEB Bisszyt t\xEB t\xEB p\xEBrsh\xEBndes\xEB. Mbetet n\xEB telefonin t\xEBnd.",
      "tour.hi": "P\xEBrsh\xEBndetje {name}!",
      "tour.1t": "Ky \xEBsht\xEB pik\xEBzimi yt i kapjes.",
      "tour.1b": "Nga 0 n\xEB 100: sa mir\xEB kapin sot n\xEB vendin t\xEBnd. Era, presioni, drita, temperatura e ujit dhe ndalimet jan\xEB llogaritur tashm\xEB.",
      "tour.2t": "Or\xEBt m\xEB t\xEB mira",
      "tour.2b": "E gjelb\xEBr do t\xEB thot\xEB: nisu. Prek nj\xEB dit\xEB ose nj\xEB or\xEB p\xEBr t\xEB par\xEB pse.",
      "tour.3t": "\xC7far\xEB vihet n\xEB kallam",
      "tour.3b": "Montimi i duhur p\xEBr temperatur\xEBn e ujit, er\xEBn dhe peshkun \u2013 me pesh\xEB, thell\xEBsi dhe rit\xEBm. Mjaft me hamendje n\xEB breg.",
      "tour.4t": "Sa thell\xEB \xEBsht\xEB p\xEBrpara teje",
      "tour.4b": "Profili i thell\xEBsis\xEB nga bregu n\xEB liqen: sheh sa larg duhet t\xEB hedh\xEBsh p\xEBr t\xEB arritur buz\xEBn.",
      "tour.5t": "Kapje nga e gjith\xEB Zvicra",
      "tour.5b": "N\xEB komunitet sheh \xE7far\xEB kap\xEBn t\xEB tjer\xEBt sot \u2013 dhe tregon kapjen t\xEBnde.",
      "tour.6t": "Mos e humb m\xEB kurr\xEB koh\xEBn m\xEB t\xEB mir\xEB",
      "tour.6b": "T\xEB shkruajm\xEB mbr\xEBmjen para nj\xEB dite t\xEB mir\xEB dhe t\xEB paralajm\xEBrojm\xEB p\xEBr stuhi \u2013 me emrin t\xEBnd, pa reklama.",
      "tour.home": "K\xEBshill\xEB: n\xEB Safari prek Ndaj \u203A \xABShto n\xEB ekranin baz\xEB\xBB. K\xEBshtu Bisszyt hapet si aplikacion dhe mund t\xEB t\xEB kujtoj\xEB koh\xEBn m\xEB t\xEB mir\xEB.",
      "tour.next": "Vazhdo",
      "tour.skip": "Kap\xEBrce",
      "tour.done": "Fillojm\xEB",
      "tour.later": "M\xEB von\xEB",
      "tour.notif": "Po, m\xEB kujto",
      "tour.notifFail": "Njoftimet nuk u aktivizuan. I gjen te cil\xEBsimet.",
      "trial.inviteT": "{name}, provo Bisszyt falas p\xEBr {n} dit\xEB",
      "trial.inviteT0": "Provo Bisszyt falas p\xEBr {n} dit\xEB",
      "trial.used": "E ke p\xEBrdorur Bisszyt n\xEB {n} dit\xEB.",
      "trial.catches": "N\xEB ditar: {n}.",
      "trial.inviteB": "Sot CHF 0. Pastaj nga {y} n\xEB muaj (abonim vjetor). T\xEB kujtojm\xEB 2 dit\xEB para fundit; anulohet me nj\xEB prekje.",
      "trial.preview": "Edhe {n} dit\xEB gjith\xE7ka e hapur \u2013 edhe pa prov\xEB.",
      "trial.preview1": "Sot gjith\xE7ka \xEBsht\xEB ende e hapur pa prov\xEB.",
      "trial.inviteBtn": "Shiko prov\xEBn falas {n}-ditore",
      "gate.kickerName": "Gr\xFCezi {name}! Sot n\xEB vendin t\xEBnd:",
      "gate.keep": "Me prov\xEBn falas gjith\xE7ka vazhdon pa nd\xEBrprerje.",
      "pro.terms": "Prova zgjat {n} dit\xEB; n\xEBse anulon m\xEB par\xEB, nuk paguan asgj\xEB. Abonimi rinovohet automatikisht dhe mund t\xEB anulohet n\xEB \xE7do koh\xEB: n\xEB Bisszyt te Cil\xEBsimet \u203A Bisszyt Pro \u203A Menaxho abonimin (n\xEBse u ble n\xEB App Store ose Google Play, atje).",
      "push.stormTitleS": "{spot}: paralajm\xEBrim stuhie",
      "push.stormN": "{name}, kujdes: {what} rreth or\xEBs {hour}:00.",
      "push.dailyTitleS": "Nes\xEBr: {spot}",
      "push.dailyN": "{name}, nes\xEBr m\xEB mir\xEB rreth or\xEBs {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, njoftimet funksionojn\xEB \u2713",
      "mail.subject": "Lidhja jote e hyrjes n\xEB Bisszyt",
      "mail.body": "Prek butonin p\xEBr t\xEB hyr\xEB n\xEB Bisszyt. Lidhja vlen 15 minuta dhe vet\xEBm nj\xEB her\xEB.",
      "mail.button": "Hyr n\xEB Bisszyt",
      "mail.ignore": "Nuk e ke k\xEBrkuar? Thjesht injoroje k\xEBt\xEB email.",
      "cm.emailLabel": "Email",
      "cm.emailSend": "D\xEBrgo lidhjen",
      "cm.emailSent": "Lidhja u d\xEBrgua. Hape emailin n\xEB k\xEBt\xEB pajisje dhe prek butonin.",
      "cm.emailFail": "D\xEBrgimi d\xEBshtoi. Provo p\xEBrs\xEBri m\xEB von\xEB.",
      "cm.emailMany": "Shum\xEB p\xEBrpjekje. Provo pas 15 minutash.",
      "cm.or": "ose",
      "cm.loginOk": "Je i identifikuar.",
      "cm.loginBad": "Kjo lidhje ka skaduar ose \xEBsht\xEB p\xEBrdorur tashm\xEB.",
      "shop.payMixed": "Paguaj: {w} portofol + {c} kart\xEB",
      "adm.st.new": "E re",
      "adm.st.ordered": "U porosit",
      "adm.st.shipped": "U d\xEBrgua",
      "adm.st.cancelled": "Anuluar",
      "trial.ends": "Prova falas mbaron m\xEB {day}; pastaj fillon abonimi: {price}. N\xEBse nuk e do, mund ta anulosh sot.",
      "pro.tl.day5B": "T\xEB kujtojm\xEB n\xEB aplikacion 2 dit\xEB para fundit",
      "ch.made": "E b\xEBr\xEB p\xEBr liqenet zvicerane",
      "cm.allCH": "E gjith\xEB Zvicra",
      "cm.emptyFeed": "Ende pa postime. Ndaj kapjen e par\xEB!",
      "cm.like": "Petri Heil",
      "cm.comments": "Komente",
      "cm.showComments": "Komentet ({n})",
      "cm.loadMore": "Ngarko m\xEB shum\xEB",
      "cm.featured": "Profili i ve\xE7uar",
      "cm.menu": "Opsione",
      "cm.noComments": "Ende pa komente. Shkruaj t\xEB parin.",
      "cm.writeComment": "Shkruaj nj\xEB koment\u2026",
      "cm.send": "D\xEBrgo",
      "cm.noPosts": "Ende pa postime.",
      "cm.caption": "P\xEBrshkrimi",
      "cm.captionPh": "Si e kape? Karrem, or\xEB, mot\u2026",
      "cm.length": "Gjat\xEBsia (cm)",
      "jr.shareCommunity": "Ndaje n\xEB komunitet",
      "im.title": "Ftesa ia vlen: llogaria",
      "im.friends": "Shok\xEB",
      "im.monthlyPlan": "Plani mujor",
      "im.yearlyPlan": "Plani vjetor",
      "im.sets": "Shembull: 10 shok\xEB n\xEB planin mujor sjellin {n} sete drop shot nga {set} n\xEB vit.",
      "im.note": "15 % p\xEBr pages\xEB: {m} n\xEB planin mujor, {y} n\xEB at\xEB vjetor. Vet\xEBm kur shoku yt paguan v\xEBrtet.",
      "adm.orders": "Porosit\xEB ({n})",
      "adm.none": "Ende asnj\xEB porosi.",
      "shop.walletHas": "N\xEB portofolin t\xEBnd: {v}",
      "shop.payWallet": "Paguaj me portofol: {v}",
      "shop.ordered": "Porosia u mor. E porosisim te Decathlon dhe ta d\xEBrgojm\xEB n\xEB adres\xEB.",
      "shop.orderFail": "Porosia d\xEBshtoi. Kontrollo adres\xEBn dhe provo p\xEBrs\xEBri.",
      "shop.a.name": "Emri i plot\xEB",
      "shop.a.street": "Rruga dhe numri",
      "shop.a.zip": "Kodi postar",
      "shop.a.city": "Qyteti",
      "qc.petri": "Petri Heil, {name}! Tregoja nj\xEB shoku peshkatar.",
      "qc.petri0": "Petri Heil! Tregoja nj\xEB shoku peshkatar.",
      "wl.title": "Portofoli im",
      "wl.pitch": "Fto shok\xEB peshkatar\xEB: sa her\xEB q\xEB paguajn\xEB, 15 % e pages\xEBs shkon n\xEB portofolin t\xEBnd. E p\xEBrdor p\xEBr t\xEB porositur pajisje.",
      "wl.yourCode": "Kodi yt i ftes\xEBs",
      "wl.invite": "Fto nj\xEB shok",
      "wl.active": "shok\xEB aktiv\xEB",
      "wl.perMonth": "n\xEB muaj tani",
      "wl.pending": "n\xEB pritje",
      "wl.toOrder": "Edhe {v} p\xEBr porosin\xEB e par\xEB (minimumi CHF 30)",
      "wl.canOrder": "Mund t\xEB porosit\xEBsh me portofolin",
      "wl.codePh": "Kodi i ftes\xEBs (n\xEBse ke)",
      "wl.redeem": "P\xEBrdor",
      "wl.claimed": "Kodi u shtua, faleminderit!",
      "wl.rules": "Krediti shtohet vet\xEBm n\xEB dit\xEBt kur shoku yt paguan dhe p\xEBrdoret pas 14 dit\xEBsh. Nj\xEB pages\xEB e rimbursuar anulon kreditin. Bilanci nuk paguhet n\xEB para, p\xEBrdoret p\xEBr pajisje. Fiton vet\xEBm nga personat q\xEB i ke ftuar drejtp\xEBrdrejt.",
      "wl.shareText": "{name} t\xEB fton n\xEB Bisszyt: ora m\xEB e mir\xEB sipas liqenit, er\xEBs dhe temperatur\xEBs s\xEB ujit. Kodi im: {code}",
      "wl.st.none": "nuk ka filluar",
      "wl.st.trial": "n\xEB prov\xEB",
      "wl.st.active": "aktiv",
      "wl.st.past_due": "pagesa n\xEB pritje",
      "wl.st.canceled": "ndaloi",
      "wl.e.code": "Kod i pavlefsh\xEBm.",
      "wl.e.already": "Ke tashm\xEB nj\xEB kod ftese.",
      "wl.e.too_late": "Kodi mund t\xEB shtohet vet\xEBm brenda 7 dit\xEBve pas regjistrimit.",
      "wl.e.already_paying": "Pas abonimit nuk mund t\xEB shtohet kod.",
      "wl.e.unknown": "Nuk e gjet\xEBm k\xEBt\xEB kod.",
      "wl.e.self": "Nuk mund t\xEB p\xEBrdor\xEBsh kodin t\xEBnd.",
      "pro.tl.today": "Sot",
      "pro.tl.todayB": "Gjith\xE7ka e hapur, CHF 0",
      "pro.tl.day5": "Dita 5",
      "pro.tl.day7": "Dita 7",
      "pro.tl.day7B": "Fillon abonimi: {v}; anulo kurdo",
      "pro.manage": "Menaxho abonimin",
      "pro.fail": "Di\xE7ka shkoi keq. Provo p\xEBrs\xEBri.",
      "gate.kicker": "Gr\xFCezi! Sot n\xEB vendin t\xEBnd:",
      "gate.window": "Ora m\xEB e mir\xEB {w}",
      "gate.noWindow": "Sot nuk ka dritare qart\xEBsisht t\xEB mir\xEB",
      "gate.score": "Nota e dit\xEBs {n}/100",
      "shop.title": "Sete pajisjesh",
      "shop.intro": "Gjith\xE7ka q\xEB i duhet nj\xEB metode, n\xEB nj\xEB list\xEB. Produktet porositen p\xEBr ty nga Decathlon Zvic\xEBr dhe d\xEBrgohen n\xEB adres\xEBn t\xEBnde.",
      "shop.setFor": "Set p\xEBr {tech}",
      "shop.partsOnly": "Vet\xEBm aksesor\xEB",
      "shop.complete": "Me kallam + mulinel\xEB",
      "shop.view": "Shiko te Decathlon",
      "shop.add": "Shto n\xEB shport\xEB",
      "shop.added": "U shtua n\xEB shport\xEB",
      "shop.cart": "Shporta",
      "shop.clear": "Zbraz",
      "shop.total": "Totali",
      "shop.left": "Edhe {v} p\xEBr porosi (minimumi CHF 30)",
      "shop.ready": "Gati p\xEBr porosi",
      "shop.order": "Porosit",
      "shop.soon": "Porosia, portofoli dhe pagesa hapen me publikimin n\xEB App Store / Google Play.",
      "shop.note": "\xC7mimet nga decathlon.ch m\xEB {date}, mund t\xEB ndryshojn\xEB; vlen \xE7mimi n\xEB momentin e porosis\xEB. Imazhet jan\xEB vizatime t\xEB llojit t\xEB artikullit, jo foto produkti.",
      "shop.patent": "Karremat artificial\xEB k\xEBrkojn\xEB leje n\xEB shum\xEB liqene; kontrollo rregullat e liqenit.",
      "shop.openSet": "Set p\xEBr k\xEBt\xEB metod\xEB: {v}",
      "shop.myRods": "Kallamat e mi",
      "gk.rod": "Kallami: hedh karremin dhe p\xEBrcjell kafshimin",
      "gk.reel": "Mulineli: mban fijen dhe t\xEBrheq peshkun",
      "gk.braid": "Fija e thurur: pa elasticitet, kafshimi vjen direkt",
      "gk.fluoro": "Fija fluorokarbon: pothuajse e padukshme n\xEB uj\xEB",
      "gk.dsweight": "Plumbi drop shot: mban pajisjen n\xEB fund",
      "gk.hook": "Grepa: p\xEBr drop shot dhe wacky",
      "gk.softbait": "Karrem silikoni: imiton nj\xEB peshk t\xEB vog\xEBl",
      "gk.jighead": "Koka jig: pesha dhe grepi n\xEB nj\xEB",
      "gk.leader": "Fija \xE7eliku: e domosdoshme kund\xEBr dh\xEBmb\xEBve t\xEB mlyshit",
      "gk.shadset": "Karrema silikoni t\xEB montuar",
      "set.privacy": "Privat\xEBsia",
      "cm.joinHint": "Nj\xEB prekje p\xEBr t\xEB hyr\xEB dhe ndar\xEB kapjen",
      "cm.post": "Ndaj kapjen",
      "cm.latest": "Kapjet e fundit t\xEB komunitetit",
      "cm.ctaLive": "Ndaj foton e kapjes dhe n\xEBse do vendin, q\xEB ta shohin peshkatar\xEBt e tjer\xEB.",
      "cm.delete": "Fshi",
      "cm.report": "Raporto",
      "cm.reported": "U raportua, faleminderit.",
      "cm.posted": "U nda!",
      "cm.signinT": "Hyr",
      "cm.signinB": "Hyr p\xEBr t\xEB ndar\xEB kapjen. Ruajm\xEB vet\xEBm emrin dhe email-in; numri dhe vendi jan\xEB opsionale.",
      "cm.signinFail": "Hyrja d\xEBshtoi. Provo p\xEBrs\xEBri.",
      "cm.signinPrivacy": "Mund ta fshish llogarin\xEB dhe t\xEB gjitha postimet kurdo te Cil\xEBsimet > Profili.",
      "cm.needPhoto": "Zgjidh nj\xEB foto.",
      "cm.postFail": "Ndarja d\xEBshtoi. Kontrollo lidhjen dhe provo p\xEBrs\xEBri.",
      "cm.pickPhoto": "Zgjidh foto",
      "cm.species": "Peshku",
      "cm.date": "Data",
      "cm.place": "Vendi",
      "cm.placeNote": "Vendndodhja e sakt\xEB nuk ruhet, vet\xEBm emri i vendit q\xEB shkruan. T\xEB dh\xEBnat e vendndodhjes n\xEB foto hiqen para d\xEBrgimit.",
      "cm.sending": "Po d\xEBrgohet\u2026",
      "cm.publish": "Ndaj",
      "pf.account": "Hyr\xEB: {email}",
      "pf.signout": "Dil",
      "pf.delAccount": "Fshi llogarin\xEB",
      "pf.delConfirm": "I sigurt? Prek p\xEBrs\xEBri: llogaria dhe t\xEB gjitha postimet fshihen",
      "pf.syncFail": "Profili nuk u ruajt n\xEB llogari.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, nj\xEB hap p\xEBrpara n\xEB \xE7do dalje",
      "pro.sub": "Provo {n} dit\xEB falas, pastaj vazhdo vjetor ose mujor.",
      "pro.yearly": "Vjetor",
      "pro.monthly": "Mujor",
      "pro.year": "vit",
      "pro.month": "muaj",
      "pro.perMonth": "vet\xEBm {v} n\xEB muaj",
      "pro.vsMonthly": "{v} n\xEB vit me planin mujor",
      "pro.flex": "Anulo \xE7do muaj",
      "pro.value": "{m} n\xEB muaj: m\xEB pak se nj\xEB kuti karremesh silikoni te Decathlon ({p}). N\xEB k\xEBmbim, nj\xEB vit t\xEB t\xEBr\xEB \xE7do dit\xEB koha e duhur dhe montimi i duhur.",
      "pro.f.ch": "E gjith\xEB Zvicra: rregullat zyrtare t\xEB 36 liqeneve, periudhat e ndalimit, madh\xEBsit\xEB minimale",
      "pro.f.days": "Parashikim 10-ditor: era, shp\xEBrthimet, shiu, presioni or\xEB pas ore",
      "pro.f.water": "Temperatura e ujit dhe harta e thell\xEBsis\xEB p\xEBr 22 liqene",
      "pro.f.best": "\xC7do dit\xEB or\xEBt m\xEB t\xEB mira dhe analiza e peshkut t\xEB synuar",
      "pro.f.tackle": "Pajisje sipas kushteve: 15 metoda, pesha, ngjyra, mbledhja",
      "pro.f.map": "Vendi yt n\xEB hart\xEB, pikat e bregut dhe rruga",
      "pro.f.log": "Ditari i kapjeve dhe parashikim q\xEB m\xEBson nga kapjet e tua",
      "pro.f.community": "Komuniteti: kapjet dhe vendet e peshkatar\xEBve t\xEB tjer\xEB",
      "pro.f.noads": "P\xEBrdorim pa kufi, pa reklama",
      "pro.cta": "Fillo {n} dit\xEB falas",
      "pro.soon": "Abonimi fillon me publikimin n\xEB App Store dhe Google Play. Deri at\xEBher\xEB gjith\xE7ka \xEBsht\xEB e hapur falas.",
      "pf.createT": "Krijo profilin",
      "pf.createB": "Mjafton emri: aplikacioni t\xEB flet me em\xEBr. Foto, num\xEBr dhe vendi i preferuar vet\xEBm n\xEBse do.",
      "pf.create": "Krijo",
      "pf.edit": "Ndrysho",
      "pf.phonePublic": "i duksh\xEBm p\xEBr peshkatar\xEBt e tjer\xEB",
      "pf.phoneHidden": "i fshehur",
      "pf.needName": "Shkruaj emrin t\xEBnd.",
      "pf.badEmail": "Adresa e email-it duket e pavlefshme.",
      "pf.badPhone": "Numri i telefonit duket i pavlefsh\xEBm.",
      "pf.badPhoto": "Fotoja nuk u lexua.",
      "pf.photo": "Foto",
      "pf.photoRemove": "Hiq",
      "pf.name": "Emri",
      "pf.email": "Email",
      "pf.phone": "Telefoni",
      "pf.optional": "opsional",
      "pf.showPhone": "Trego numrin tim te peshkatar\xEBt e tjer\xEB (p\xEBr t\xEB peshkuar bashk\xEB)",
      "pf.spot": "Vendi i preferuar",
      "pf.useSpot": "Vendi aktual",
      "pf.local": "Profili ruhet tani vet\xEBm n\xEB k\xEBt\xEB pajisje. Kur t\xEB vijn\xEB llogarit\xEB mund ta kalosh n\xEB llogarin\xEB t\xEBnde.",
      "pf.save": "Ruaj",
      "pf.cancel": "Anulo",
      "pf.delete": "Fshi profilin",
      "pf.askT": "A t\xEB njihemi?",
      "pf.askB": "Po p\xEBrdor Bisszyt prej disa dit\xEBsh. Me emrin t\xEBnd aplikacioni t\xEB flet personalisht. Zgjat 10 sekonda, pjesa tjet\xEBr \xEBsht\xEB opsionale.",
      "pf.later": "Jo tani",
      "gr.m": "Mir\xEBm\xEBngjes, {name}",
      "gr.d": "Mir\xEBdita, {name}",
      "gr.e": "Mir\xEBmbr\xEBma, {name}",
      "gr.n": "Nat\xEBn e mir\xEB, {name}",
      "share.cta": "D\xEBrgoja nj\xEB shoku peshkatar",
      "share.text": "Me k\xEBt\xEB aplikacion shoh or\xEBn m\xEB t\xEB mir\xEB t\xEB peshkimit sipas liqenit, er\xEBs dhe temperatur\xEBs s\xEB ujit. Hidhi nj\xEB sy:",
      "share.textName": "{name} t\xEB rekomandon Bisszyt: ora m\xEB e mir\xEB sipas liqenit, er\xEBs dhe temperatur\xEBs s\xEB ujit, dhe pajisja e duhur.",
      "share.copied": "Lidhja u kopjua",
      "cm.tab": "Komuniteti",
      "cm.dev": "Zhvilluesi i aplikacionit",
      "cm.spot": "Vendi i preferuar",
      "cm.posts": "Postime: {n}",
      "cm.verified": "Llogari e verifikuar",
      "cm.ctaT": "Trego edhe kapjen t\xEBnde k\xEBtu",
      "cm.ctaB": "S\xEB shpejti secili do t\xEB hap\xEB profilin e vet: ndaj kapjen me foto, trego n\xEBse do vendin e preferuar dhe peshko bashk\xEB me peshkatar\xEB t\xEB tjer\xEB. Regjistro q\xEB tani kapjet e tua.",
      "cm.ctaBtn": "Regjistro kapjen",
      "tk.noneGood": "Asnj\xEB metod\xEB nuk p\xEBrshtatet v\xEBrtet n\xEB k\xEBt\xEB or\xEB dhe pik\xEB; m\xEB posht\xEB opsioni m\xEB pak i keq.",
      "tk.weak": "I dob\xEBt tani ({n})",
      "tk.fit": "P\xEBrshtatja {n}",
      "tk.freeArtificial": "Pa leje (peshkim i lir\xEB) shum\xEB liqene lejojn\xEB vet\xEBm karrem natyral (p.sh. Bodensee, Walensee, Z\xFCrichsee). Karremat artificial\xEB si jig, drop shot ose spinner zakonisht k\xEBrkojn\xEB leje; kontrollo rregullat e liqenit.",
      "tk.freeNatural": "Karrem natyral: lloji q\xEB peshkimi i lir\xEB pa leje e lejon n\xEB shum\xEB liqene (p.sh. Bodensee, Walensee, Z\xFCrichsee); detajet ndryshojn\xEB sipas liqenit.",
      "tk.lakeGear": "{lake}: rregullat zyrtare t\xEB pajisjeve",
      "adv.c.worm": "Krimb i fresk\xEBt ose larva",
      "adv.c.deadbait": "Peshq t\xEB vegj\xEBl nga i nj\xEBjti liqen (kontrollo rregullat)",
      "adv.s.still": "L\xEBre t\xEB qet\xEB, l\xEBvize shum\xEB leht\xEB her\xEB pas here"
    };
  }
});

// ../src/i18n/es.ts
var es;
var init_es = __esm({
  "../src/i18n/es.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    es = {
      "app.updated": "Actualizado {age}",
      "app.loading": "Cargando\u2026",
      "app.auto": "autom\xE1tico cada 10 min",
      "app.newVersion": "Hay una nueva versi\xF3n disponible.",
      "app.update": "Actualizar",
      "app.refresh": "Recargar",
      "tab.panel": "Resumen",
      "tab.forecast": "Pron\xF3stico",
      "tab.fish": "Peces",
      "tab.map": "Mapa",
      "tab.more": "Diario",
      "spot.select": "Elegir sitio",
      "spot.fromMap": "Elegir en el mapa",
      "spot.main": "Halbinsel Au \xB7 Muelle",
      "err.section": "No se pudo cargar esta secci\xF3n",
      "err.retry": "Reintentar",
      "time.now": "ahora mismo",
      "time.min": "hace {n} min",
      "time.hour": "hace {n} h",
      "time.day": "hace {n} d\xEDas",
      "day.today": "Hoy",
      "day.tomorrow": "Ma\xF1ana",
      "slot.sabah": "Ma\xF1ana",
      "slot.ogle": "Mediod\xEDa",
      "slot.os": "Tarde",
      "slot.aksam": "Noche",
      "slot.past": "Pasado",
      "kind.MEASURED": "Medido",
      "kind.FORECAST": "Pron\xF3stico",
      "kind.MODELLED": "Modelo",
      "kind.DERIVED": "Calculado",
      "kind.HEURISTIC": "Regla pr\xE1ctica",
      "kind.HISTORICAL": "Hist\xF3rico",
      "kind.UNAVAILABLE": "Sin datos",
      "src.live": "actualizado",
      "src.cached": "en cach\xE9",
      "src.error": "error",
      "src.loading": "cargando",
      "lvl.iyi": "Bueno",
      "lvl.orta": "Regular",
      "lvl.kotu": "Malo",
      "lvl.yok": "Sin datos",
      "score.veryGood": "Muy bueno",
      "score.good": "Bueno",
      "score.ok": "Regular",
      "score.weak": "Flojo",
      "score.blocked": "No apto",
      "dayT.veryGood": "D\xEDa muy bueno",
      "dayT.good": "Buen d\xEDa",
      "dayT.ok": "D\xEDa regular",
      "dayT.weak": "D\xEDa flojo",
      "r.wind.calm": "Calma",
      "r.wind.light": "Flojo",
      "r.wind.moderate": "Moderado",
      "r.wind.fresh": "Fresco",
      "r.wind.strong": "Muy fuerte",
      "r.gust.ok": "Tranquilo",
      "r.gust.care": "Precauci\xF3n",
      "r.gust.hard": "Fuertes",
      "r.gust.danger": "Peligrosas",
      "r.rain.dry": "Seco",
      "r.rain.light": "Muy d\xE9bil",
      "r.rain.rain": "Lluvioso",
      "r.rain.heavy": "Lluvia fuerte",
      "r.press.falling": "Bajando",
      "r.press.steady": "Estable",
      "r.press.rising": "Subiendo r\xE1pido",
      "r.side.on": "del lago hacia la orilla",
      "r.side.off": "de tierra hacia el lago",
      "r.side.cross": "a lo largo de la orilla",
      "r.noData": "Sin datos",
      "dir.variable": "Sin direcci\xF3n (muy d\xE9bil)",
      "dir.0": "Del norte",
      "dir.1": "Del nornordeste",
      "dir.2": "Del nordeste",
      "dir.3": "Del estenordeste",
      "dir.4": "Del este",
      "dir.5": "Del estesudeste",
      "dir.6": "Del sudeste",
      "dir.7": "Del sudsudeste",
      "dir.8": "Del sur",
      "dir.9": "Del sudsudoeste",
      "dir.10": "Del sudoeste",
      "dir.11": "Del oestesudoeste",
      "dir.12": "Del oeste",
      "dir.13": "Del oestenoroeste",
      "dir.14": "Del noroeste",
      "dir.15": "Del nornoroeste",
      "face.0": "norte",
      "face.1": "nornordeste",
      "face.2": "nordeste",
      "face.3": "estenordeste",
      "face.4": "este",
      "face.5": "estesudeste",
      "face.6": "sudeste",
      "face.7": "sudsudeste",
      "face.8": "sur",
      "face.9": "sudsudoeste",
      "face.10": "sudoeste",
      "face.11": "oestesudoeste",
      "face.12": "oeste",
      "face.13": "oestenoroeste",
      "face.14": "noroeste",
      "face.15": "nornoroeste",
      "wx.clear": "Despejado",
      "wx.partly": "Parcialmente nublado",
      "wx.cloud": "Cubierto",
      "wx.fog": "Niebla",
      "wx.drizzle": "Llovizna",
      "wx.rain": "Lluvia",
      "wx.snow": "Nieve",
      "wx.showers": "Chubascos",
      "wx.snowShowers": "Chubascos de nieve",
      "wx.storm": "Tormenta",
      "wx.variable": "Variable",
      "wx.unknown": "Desconocido",
      "q.wind": "Viento",
      "q.gust": "Rachas",
      "q.rain": "Lluvia",
      "q.pressure": "Presi\xF3n",
      "q.air": "Aire",
      "q.water": "Agua",
      "q.waterModel": "Agua (modelo)",
      "q.feels": "sensaci\xF3n {v}\xB0",
      "q.cloud": "nubes {v}%",
      "q.time": "Hora",
      "u.kmh": "km/h",
      "d.bestHour": "Mejor hora {time} \xB7 {species}",
      "d.legend.good": "Bueno",
      "d.legend.ok": "Regular",
      "d.legend.weak": "Flojo",
      "d.legend.none": "No apto / noche",
      "d.wxStrip": "Tiempo por hora",
      "d.week": "10 d\xEDas",
      "d.farNote": "D\xEDa lejano: solo el modelo ECMWF, puede cambiar a medida que se acerca la fecha. Los datos se actualizan cada 10 minutos.",
      "d.farTag": "1 modelo",
      "d.hourly": "Franjas del d\xEDa",
      "d.bestTag": "Mejor d\xEDa",
      "d.statWind": "Viento, km/h",
      "d.statGust": "Rachas, km/h",
      "d.bySpecies": "Por especie",
      "d.nowMeasured": "Medido {time} ({age}) \xB7 estaci\xF3n {station}, {km} km",
      "d.depth": "Profundidad desde el muelle hacia el lago",
      "d.sources": "Fuentes de datos y actualidad",
      "d.danger": "{what} previsto hacia las {time}.",
      "d.dangerStorm": "Tormenta",
      "d.dangerGust": "Rachas peligrosas ({v} km/h)",
      "d.best.great": "Mejor {ranges}",
      "d.best.good": "Bueno: {ranges}",
      "d.best.none": "Ninguna franja claramente buena",
      "d.flag.storm": "riesgo de tormenta",
      "d.flag.gusty": "rachas fuertes",
      "d.flag.rainy": "lluvioso",
      "d.and": " y ",
      "slot.bestAt": "Lo mejor: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Muelle",
      "p.lake": "lago",
      "p.light": "Ca\xF1a ligera (~30 m de lance): fondo a unos {d} m",
      "p.heavy": "Jig pesado (~50 m de lance): fondo a unos {d} m",
      "p.shallow": "Los primeros {m} m de agua somera no est\xE1n medidos (menos de 5 m).",
      "p.loading": "Cargando datos de profundidad\u2026",
      "p.none": "No hay perfil de profundidad para este sitio.",
      "h.close": "Cerrar",
      "h.why": "{label} \u2014 \xBFpor qu\xE9?",
      "h.model": "Modelo: {m} \xB7 La puntuaci\xF3n es una regla pr\xE1ctica, no una garant\xEDa de captura.",
      "h.windIs": "El viento sopla {side}.",
      "h.lastModel": "(\xFAltimo valor del modelo)",
      "f.numbers": "Valores por hora",
      "f.hideNumbers": "Ocultar valores",
      "f.colorNote": "Color: verde bueno, amarillo regular, rojo malo. Viento y rachas en km/h, lluvia en mm/h. Toca una fila \u2192 detalles de esa hora.",
      "f.models": "\xBFQu\xE9 modelo se usa?",
      "f.hideModels": "Ocultar info del modelo",
      "f.hours": "{n} horas",
      "f.noData": "sin datos",
      "f.modelsNote": "Para cada hora se usa el modelo disponible m\xE1s preciso: {list}.",
      "fi.goodHours": "Horas buenas: {ranges}",
      "fi.noGood": "No hay horas claramente buenas para esta especie.",
      "fi.peak": "pico {time}",
      "fi.note": "Toca una barra de color \u2192 explicaci\xF3n de esa hora. La puntuaci\xF3n es una regla pr\xE1ctica. Tienes {n} registros.",
      "fi.learnOn": "La puntuaci\xF3n ahora tambi\xE9n tiene en cuenta tus capturas.",
      "fi.learnOff": "Tras 20 registros la puntuaci\xF3n empieza a aprender de tus capturas.",
      "fi.mine": "De tu diario",
      "fi.insight": "{species}: la mayor\xEDa de tus capturas con viento de {wind} km/h y por la {slot} ({n} registros).",
      "fi.techniques": "T\xE9cnicas para {species}",
      "hb.early": "madrugada",
      "hb.morning": "ma\xF1ana",
      "hb.noon": "mediod\xEDa",
      "hb.afternoon": "tarde",
      "hb.evening": "noche",
      "fx.safety": "Seguridad",
      "fx.gust": "Rachas",
      "fx.hours": "Horario permitido",
      "fx.season": "Temporada",
      "fx.wind": "Viento",
      "fx.onshore": "Viento hacia la orilla",
      "fx.offshore": "Viento de tierra",
      "fx.cross": "Viento lateral",
      "fx.side": "Orientaci\xF3n de la orilla",
      "fx.waves": "Olas",
      "fx.light": "Luz",
      "fx.pressure": "Presi\xF3n",
      "fx.water": "Temperatura del agua",
      "fx.wtrend": "Tendencia del agua",
      "fx.cloud": "Nubosidad",
      "fx.rain": "Lluvia",
      "fx.depth": "Profundidad",
      "fx.personal": "Tus registros",
      "fx.closed": "Veda",
      "fd.closed": "Esta especie est\xE1 ahora en veda en este lago \u2014 suelta cualquier captura de inmediato.",
      "fd.protected": "Esta especie est\xE1 protegida todo el a\xF1o en este lago.",
      "fd.storm": "Tormenta prevista \u2014 una ca\xF1a de carbono atrae los rayos, abandona la orilla.",
      "fd.gustDanger": "Rachas de {v} km/h \u2014 peligroso.",
      "fd.gustCare": "Rachas de {v} km/h \u2014 lance y control dif\xEDciles.",
      "fd.hours": "Fuera del horario de pesca permitido en este lago.",
      "fd.spawn": "Posible \xE9poca de freza \u2014 trata los peces con cuidado, considera soltarlos.",
      "fd.season.top": "Temporada muy buena (alimentaci\xF3n de oto\xF1o).",
      "fd.season.good": "Buena temporada.",
      "fd.season.weak": "Temporada floja \u2014 peces profundos y ap\xE1ticos.",
      "fd.season.mid": "Temporada media.",
      "fd.wind.none": "Sin datos de viento.",
      "fd.wind.calm": "Calma ({v} km/h) \u2014 lance f\xE1cil, contacto claro con el fondo.",
      "fd.wind.light": "Viento flojo ({v} km/h) \u2014 bueno.",
      "fd.wind.fresh": "Viento fresco ({v} km/h) \u2014 el contacto con el fondo con se\xF1uelos ligeros se complica.",
      "fd.wind.strong": "Viento muy fuerte ({v} km/h) \u2014 dif\xEDcil de controlar.",
      "fd.onshore": "El viento sopla del lago hacia la orilla: el pez pasto es empujado hacia la orilla.",
      "fd.onshoreStrong": "Fuerte viento hacia la orilla: olas y salpicaduras, precauci\xF3n.",
      "fd.offshore": "El viento sopla de tierra hacia el lago: el agua junto a la orilla sigue en calma.",
      "fd.cross": "Viento lateral: ligera deriva, f\xE1cil de controlar.",
      "fd.side.unknown": "Orientaci\xF3n de la orilla desconocida o viento muy d\xE9bil.",
      "fd.waves": "Olas estimadas ~{cm} cm ({km} km de agua libre a barlovento) \u2014 se\xF1uelos ligeros dif\xEDciles de controlar.",
      "fd.light.twilight": "Amanecer o anochecer \u2014 el momento m\xE1s activo.",
      "fd.light.nightZander": "Oscuridad \u2014 ahora caza la lucioperca.",
      "fd.light.night": "Oscuridad \u2014 esta especie caza con la vista, poca actividad.",
      "fd.light.bright": "Sol fuerte del mediod\xEDa \u2014 la lucioperca se retira a lo hondo.",
      "fd.light.soft": "D\xEDa nublado \u2014 luz suave.",
      "fd.press.falling": "Presi\xF3n bajando ({v} hPa / 3 h) \u2014 actividad antes del frente.",
      "fd.press.rising": "Presi\xF3n subiendo r\xE1pido (+{v} hPa / 3 h) \u2014 calma tras el frente.",
      "fd.press.post": "+{v} hPa en 24 h \u2014 tras un frente.",
      "fd.press.steady": "Presi\xF3n estable.",
      "fd.water.ok": "{v} \xB0C (modelo) \u2014 adecuada.",
      "fd.water.out": "{v} \xB0C (modelo) \u2014 fuera del rango preferido de {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Temperatura del agua no disponible.",
      "fd.wtrend.cool": "El agua se est\xE1 enfriando ({v} \xB0C/d\xEDa).",
      "fd.wtrend.warm": "El agua se est\xE1 calentando (+{v} \xB0C/d\xEDa).",
      "fd.cloud": "Cielo cubierto ({v}%).",
      "fd.rain.mod": "Lluvia continua {v} mm/h \u2014 m\xE1s dif\xEDcil controlar el se\xF1uelo y aguantar en la orilla.",
      "fd.rain.shower": "Chubascos: aire inestable, posibles rachas repentinas.",
      "fd.rain.risk": "Probabilidad de lluvia {v}\xA0%.",
      "fd.rain.heavy": "Lluvia fuerte {v} mm/h \u2014 mala para pescar desde la orilla.",
      "fd.rain.light": "Lluvia d\xE9bil {v} mm/h \u2014 apenas afecta a la picada.",
      "fd.depth.none": "No hay agua medida de m\xE1s de 5 m al alcance del lance.",
      "fd.depth.pike": "~{v} m al alcance del lance \u2014 el lucio tambi\xE9n usa el veril.",
      "fd.depth.drop": "~{v} m al alcance del lance \u2014 ventaja del veril.",
      "fd.personal.pos": "Has pescado a menudo en condiciones parecidas.",
      "fd.personal.neg": "Tienes pocos registros en estas condiciones.",
      "m.layerMap": "Mapa",
      "m.layerAir": "Foto a\xE9rea",
      "m.layerDepth": "Profundidad (color + isobatas 10 m)",
      "m.layerHill": "Relieve del fondo",
      "m.picked": "Punto elegido",
      "m.checking": "comprobando el cant\xF3n\u2026",
      "m.namePh": "Nombre del sitio (p. ej. punta del muelle)",
      "m.save": "Guardar como sitio",
      "m.added": "A\xF1adido y seleccionado.",
      "m.spotN": "Sitio {n}",
      "m.saved": "Sitios guardados",
      "m.delete": "Eliminar",
      "m.about": "Sobre los datos de profundidad",
      "m.locating": "Buscando la ubicaci\xF3n\u2026",
      "m.noGeo": "La ubicaci\xF3n no est\xE1 disponible.",
      "m.geoAcc": "Precisi\xF3n \xB1{m} m (la ubicaci\xF3n se queda en el dispositivo).",
      "m.geoErr": "Ubicaci\xF3n no disponible: {e}",
      "m.main": "Muelle de Au",
      "qc.button": "Captura",
      "qc.saved": "{species} guardado \u2014 a\xF1ade foto y medida m\xE1s tarde en Diario \u203A Historial.",
      "qc.failed": "No se pudo guardar: {e}",
      "sp.Egli": "Perca",
      "sp.Zander": "Lucioperca",
      "sp.Hecht": "Lucio",
      "sp.Forelle": "Trucha",
      "sp.Felchen": "Cor\xE9gono",
      "sp.Seesaibling": "Salvelino \xE1rtico",
      "sp.\xC4sche": "T\xEDmalo",
      "sp.Di\u011Fer": "Otro",
      "mo.journal": "Capturas",
      "mo.notify": "Notificaciones",
      "mo.guide": "Valores",
      "mo.rules": "Normas",
      "mo.tackle": "Equipo",
      "mo.reliability": "Fiabilidad",
      "mo.sources": "Fuentes",
      "j.new": "Nueva",
      "j.history": "Historial",
      "j.stats": "Estad\xEDsticas",
      "j.count": "Cantidad",
      "j.length": "Longitud (cm)",
      "j.weight": "Peso (g)",
      "j.technique": "T\xE9cnica (drop shot, jig\u2026)",
      "j.bait": "Se\xF1uelo / color / peso",
      "j.note": "Nota",
      "j.when": "Hora (vac\xEDo = ahora)",
      "j.photo": "A\xF1adir foto",
      "j.save": "Guardar",
      "j.autoNote": "El tiempo, el viento, la presi\xF3n y la temperatura del agua de esa hora se a\xF1aden autom\xE1ticamente. Todo se queda solo en este dispositivo.",
      "j.all": "Todos",
      "j.total": "peces en total",
      "j.days": "d\xEDas",
      "j.bySpecies": "Por especie",
      "j.byMonth": "Por mes",
      "j.biggest": "Pez m\xE1s grande",
      "j.biggestLen": "el m\xE1s grande {cm} cm",
      "j.export": "Exportar (JSON)",
      "j.fish": "{n} peces",
      "j.delete": "Eliminar",
      "j.confirm": "S\xED, eliminar",
      "j.cancel": "Cancelar",
      "j.saveFail": "No se pudo guardar: {e}",
      "n.title": "Notificaciones",
      "n.homescreen": "Para notificaciones en iPhone: Safari \u2192 Compartir \u2192 A\xF1adir a pantalla de inicio, y abre la app desde la pantalla de inicio.",
      "n.unsupported": "Este dispositivo no admite Web Push (se necesita iOS 16.4 o posterior).",
      "n.storm": "Aviso de tormenta y rachas peligrosas (12 horas antes)",
      "n.daily": "Cada tarde a las 19:00 \u2014 la mejor hora de ma\xF1ana",
      "n.enable": "Activar notificaciones",
      "n.test": "Enviar prueba",
      "n.disable": "Desactivar",
      "n.on": "Activadas \u2713",
      "n.off": "Desactivadas.",
      "n.testOk": "Notificaci\xF3n de prueba enviada \u2713",
      "n.testFail": "La prueba fall\xF3.",
      "n.note": "Los avisos se calculan para el sitio principal Au. El aviso de tormenta es una regla de la app, no un aviso oficial.",
      "n.denied": "Permiso de notificaciones no concedido (Ajustes del iPhone \u2192 Notificaciones \u2192 Bisszyt).",
      "n.noDevice": "Este dispositivo o navegador no admite notificaciones.",
      "n.server": "Fall\xF3 el registro en el servidor (HTTP {s}).",
      "g.title": "\xBFQu\xE9 significan los valores?",
      "g.wind": "Viento 0\u201315 km/h es bueno (calma incluida): lance f\xE1cil, contacto claro con el fondo. 15\u201322 regular, m\xE1s de 22 malo.",
      "g.gust": "Rachas por debajo de 30 tranquilas, 30\u201340 precauci\xF3n, m\xE1s de 40 malo, m\xE1s de 55 peligroso.",
      "g.dir": "Direcci\xF3n = de d\xF3nde viene el viento; la flecha indica hacia d\xF3nde sopla. El viento hacia la orilla empuja el pez pasto hacia el muelle.",
      "g.rain": "Lluvia: menos de 0,5 mm por hora cuenta como seco, m\xE1s de 2 mm es fuerte.",
      "g.press": "Presi\xF3n: estable o bajando despacio es bueno; subir m\xE1s de 2 hPa en 3 horas (tras un frente) es malo.",
      "g.ownRules": "Estos l\xEDmites son reglas pr\xE1cticas de la app, no valores oficiales.",
      "g.water": "Temperatura del agua (preferida por especie)",
      "g.colors": "Colores de la puntuaci\xF3n",
      "g.colorsText": "70 o m\xE1s bueno (80+ muy bueno) \xB7 55\u201369 regular \xB7 menos de 55 flojo \xB7 gris: noche, fuera del horario permitido o tormenta",
      "g.pressRow": "estable / bajando",
      "g.pressBad": "subiendo r\xE1pido",
      "push.stormTitle": "Au: aviso de tormenta",
      "push.storm": "{what}, hacia las {hour}:00.",
      "push.thunder": "Tormenta",
      "push.gust": "Rachas peligrosas de {v} km/h",
      "push.dailyTitle": "Ma\xF1ana en Au",
      "push.daily": "Lo mejor ma\xF1ana: hacia las {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Las notificaciones funcionan \u2713",
      "bite.tackleFor": "Montaje: {species}",
      "bite.title": "\xBFQu\xE9 pica aqu\xED?",
      "bite.at": "para las {time}",
      "bite.rodYours": "Tu ca\xF1a: {rod}",
      "bite.rodGeneric": "Ca\xF1a recomendada: acci\xF3n de lance {range} g",
      "bite.why": "\xBFPor qu\xE9 este montaje?",
      "bite.others": "Otras especies",
      "leg.open": "Permitido",
      "leg.closed": "Veda ({from}\u2013{to})",
      "leg.protected": "Protegido todo el a\xF1o",
      "leg.min": "m\xEDn. {cm} cm",
      "leg.limit": "{n} al d\xEDa",
      "leg.noLimit": "sin cupo diario",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Colores naturales (verde, marr\xF3n, plata)",
      "adv.c.bright": "Colores vivos (chartreuse, naranja, blanco)",
      "adv.c.dark": "Colores oscuros o UV (negro, morado, UV)",
      "adv.s.slow": "Recogida muy lenta, pausas largas",
      "adv.s.normal": "Ritmo normal, pausas cortas",
      "adv.s.fast": "Recogida m\xE1s r\xE1pida y viva",
      "adv.l.steel": "Bajo de acero o titanio (m\xEDnimo 7 kg) obligatorio",
      "adv.l.fluoroZ": "Bajo de fluorocarbono 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Bajo de fluorocarbono 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m de fondo al alcance del lance: m\xE1s peso para llegar al fondo.",
      "adv.r.wind": "Viento {w} km/h: m\xE1s peso contra la deriva del hilo.",
      "adv.r.calm": "Calma: m\xE1s ligero, presentaci\xF3n m\xE1s natural.",
      "adv.r.dark": "Oscuridad: una silueta oscura se ve mejor.",
      "adv.r.lowlight": "Poca luz o agua turbia: los colores vivos destacan.",
      "adv.r.clear": "Luminoso y claro: los colores naturales asustan menos.",
      "q.leader": "Bajo de l\xEDnea",
      "q.colour": "Color",
      "q.speed": "Recogida",
      "q.weight": "Peso",
      "sg.title": "Peces del lago",
      "sg.lake": "Lago",
      "sg.where": "\xBFD\xF3nde?",
      "sg.how": "C\xF3mo pescar",
      "sg.bait": "Se\xF1uelos y montaje",
      "sg.best": "Mejor \xE9poca",
      "sg.rules": "Norma del lago de Z\xFArich",
      "sg.catch": "Capturas de pescadores 2024: lago de Z\xFArich {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Fuente: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, informe anual 2024.",
      "sg.general": "Los consejos se basan en la experiencia general de pesca (reglas pr\xE1cticas), sin garant\xEDa.",
      "sg.photo": "Foto: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Detalles",
      "sg.egli.where": "Orillas rocosas, pilotes de muelles y bordes de algas cerca de la orilla; m\xE1s hondo en invierno (10\u201330 m).",
      "sg.egli.how": "Jig peque\xF1o, drop shot o cucharilla peque\xF1a cerca del fondo con saltos cortos.",
      "sg.egli.bait": "Vinilo o gusano de 5\u20137 cm; 5\u201314 g; bajo de fluorocarbono 0,20\u20130,25 mm.",
      "sg.egli.best": "Oto\xF1o (septiembre\u2013noviembre), amanecer y anochecer.",
      "sg.zander.where": "Veriles profundos y estructuras en el fondo, 10\u201325 m de d\xEDa; menos hondo al anochecer y de noche.",
      "sg.zander.how": "Jig pesado, recogida a escalones por el fondo; las picadas suelen llegar en la ca\xEDda.",
      "sg.zander.bait": "Vinilo de 10\u201312 cm, cabeza de 14\u201328 g; bajo de fluorocarbono 0,28\u20130,30 mm.",
      "sg.zander.best": "Oto\xF1o; amanecer, anochecer y d\xEDas nublados y ventosos.",
      "sg.hecht.where": "Bordes de algas y carrizos, muelles, transiciones de agua somera a profunda.",
      "sg.hecht.how": "Cucharillas, ondulantes, jerkbaits o vinilos grandes con velocidad variable.",
      "sg.hecht.bait": "Se\xF1uelos de 10\u201320 cm, 15\u201340 g; bajo de acero o titanio obligatorio.",
      "sg.hecht.best": "Oto\xF1o y principio del invierno; todo el d\xEDa, sobre todo con cielo cubierto.",
      "sg.forelle.where": "Aguas abiertas cerca de los bancos de pez pasto, en capas frescas y profundas; cerca de la superficie en primavera.",
      "sg.forelle.how": "Lances largos desde la orilla con ondulantes o pececillos; se pesca sobre todo al curric\xE1n desde barca.",
      "sg.forelle.bait": "Ondulantes de 10\u201325 g, pececillos finos; bajo de fluorocarbono 0,25\u20130,30 mm.",
      "sg.forelle.best": "Primavera (fuera de la veda); d\xEDas frescos y nublados.",
      "sg.felchen.where": "Aguas abiertas, 5\u201340 m seg\xFAn la temporada; a veces en superficie comiendo insectos.",
      "sg.felchen.how": "Sobre todo pesca vertical desde barca con la \xABHegene\xBB (tren de ninfas); dif\xEDcil desde la orilla.",
      "sg.felchen.bait": "Ninfas peque\xF1as, hilo fino 0,12\u20130,16 mm, puntera sensible.",
      "sg.felchen.best": "Primavera y verano; d\xEDas tranquilos sin viento.",
      "sg.seesaibling.where": "Agua fr\xEDa y profunda, normalmente por debajo de 20 m.",
      "sg.seesaibling.how": "Pesca vertical profunda o curric\xE1n; rara vez desde la orilla.",
      "sg.seesaibling.bait": "Ondulante peque\xF1o, pilker o ninfa; equipo fino.",
      "sg.seesaibling.best": "Final del invierno y primavera (fuera de la veda).",
      "sg.aesche.where": "Aguas corrientes, limpias y fr\xEDas; rara en el lago.",
      "sg.aesche.how": "Protegido todo el a\xF1o en el lago de Z\xFArich \u2014 su\xE9ltalo enseguida y con cuidado.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "A\xF1adir a favoritos",
      "fav.remove": "Quitar de favoritos",
      "fav.title": "Favoritos",
      "fav.here": "Est\xE1s aqu\xED",
      "m.nearYou": "Sitio guardado m\xE1s cercano: {name} ({d} m)",
      "m.follow": "Seguir mi ubicaci\xF3n",
      "tab.guide": "Gu\xEDa de peces",
      "fi.tabHours": "D\xEDa a d\xEDa",
      "leg.unknown": "No hay norma indicada para este lago",
      "leg.lakeNone": "Este sitio no est\xE1 en un lago compatible.",
      "leg.noteLake": "Normas de {lake} ({stand}). Otros lagos tienen normas distintas.",
      "leg.limitNA": "cupo diario no indicado en el documento",
      "sp.Tr\xFCsche": "Lota",
      "sp.Rotauge": "Rutilo",
      "sp.Rotfeder": "Gard\xED",
      "sp.Brachsmen": "Brema",
      "sp.Schleie": "Tenca",
      "sp.Karpfen": "Carpa",
      "sp.Alet": "Cacho",
      "sp.Hasel": "Leucisco",
      "sp.Laube": "Alburno",
      "sp.Kaulbarsch": "Acerina",
      "sp.Wels": "Siluro",
      "sp.Barbe": "Barbo",
      "sp.Sonnenbarsch": "Perca sol",
      "sg.truesche.where": "Fondo profundo y fr\xEDo; m\xE1s cerca de la orilla en invierno.",
      "sg.truesche.how": "Pesca a fondo de noche con gusano o tira de pescado.",
      "sg.truesche.best": "Invierno (diciembre\u2013febrero), de noche.",
      "sg.rotauge.where": "Bancos cerca de la orilla, junto a algas y muelles.",
      "sg.rotauge.how": "Boya con anzuelo peque\xF1o, asticot, pan o ma\xEDz.",
      "sg.rotauge.best": "Primavera y oto\xF1o, todo el d\xEDa.",
      "sg.rotfeder.where": "Zonas de orilla someras, con algas y soleadas, cerca de la superficie.",
      "sg.rotfeder.how": "Boya ligera, pan o asticot en superficie.",
      "sg.rotfeder.best": "Verano, d\xEDas c\xE1lidos y tranquilos.",
      "sg.brachsmen.where": "Planos m\xE1s profundos con fondo blando.",
      "sg.brachsmen.how": "Feeder o pesca a fondo con engodo; gusano, asticot, ma\xEDz.",
      "sg.brachsmen.best": "Final del verano y oto\xF1o, tarde y noche.",
      "sg.schleie.where": "Carrizos y algas, zonas someras y fangosas.",
      "sg.schleie.how": "Boya justo por encima del fondo; gusano o ma\xEDz.",
      "sg.schleie.best": "Principio del verano, muy temprano.",
      "sg.karpfen.where": "Bah\xEDas someras que se calientan y bordes de algas.",
      "sg.karpfen.how": "Pesca a fondo (hair rig), ma\xEDz o boilie; paciencia.",
      "sg.karpfen.best": "Mayo\u2013septiembre, noches c\xE1lidas.",
      "sg.alet.where": "Estructuras de orilla, muelles y desembocaduras de arroyos.",
      "sg.alet.how": "Boya con pan o cucharilla peque\xF1a.",
      "sg.alet.best": "De primavera a oto\xF1o.",
      "sg.hasel.where": "Cerca de la orilla en agua corriente o movida.",
      "sg.hasel.how": "Boya fina, asticot.",
      "sg.hasel.best": "Primavera y oto\xF1o.",
      "sg.laube.where": "Grandes bancos en superficie, alrededor de los muelles.",
      "sg.laube.how": "Boya muy ligera, anzuelo diminuto, asticot; tambi\xE9n se pesca como cebo.",
      "sg.laube.best": "Verano, todo el d\xEDa.",
      "sg.kaulbarsch.where": "Fondo, piedras y pilotes de muelles; junto con la perca.",
      "sg.kaulbarsch.how": "Drop shot peque\xF1o o gusano bajo boya.",
      "sg.kaulbarsch.best": "Todo el a\xF1o, sobre todo en oto\xF1o.",
      "sg.wels.where": "Pozas profundas, puertos y alrededor de estructuras.",
      "sg.wels.how": "Equipo pesado; pez cebo muerto o cebo grande de fondo; hilo resistente.",
      "sg.wels.best": "Noches de verano.",
      "sg.barbe.where": "Corriente sobre grava; sobre todo en desembocaduras (Obersee).",
      "sg.barbe.how": "Pesca a fondo; gusano o queso.",
      "sg.barbe.best": "Verano, por la tarde.",
      "sg.sonnenbarsch.where": "Orilla somera, c\xE1lida y con algas.",
      "sg.sonnenbarsch.how": "Boya peque\xF1a y gusano.",
      "sg.sonnenbarsch.best": "Verano.",
      "sg.present": "Especies registradas en este lago",
      "sg.minor": "Otras especies registradas de poco inter\xE9s para el pescador: {list}",
      "sg.noRule": "Sin norma espec\xEDfica para esta especie en esta fuente",
      "sg.rigs": "Montajes adecuados",
      "sg.fish": "Peces",
      "sg.tackle": "Montajes",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Vinilo en cabeza plomada, animado a saltos por el fondo.",
      "rig.jig.use": "5\u201328 g; vinilo peque\xF1o para perca, grande para lucioperca/lucio.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Plomo al final, anzuelo 20\u201360 cm m\xE1s arriba; el se\xF1uelo tiembla justo sobre el fondo.",
      "rig.dropshot.use": "Plomo de 7\u201320 g, vinilo de 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Plomo corredizo, cuenta y emerill\xF3n; un bajo largo deja el se\xF1uelo libre.",
      "rig.carolina.use": "10\u201325 g, bajo de 60\u2013100 cm; bueno con viento fresco.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Plomo bala delante del se\xF1uelo, punta del anzuelo oculta en el vinilo; antienganche.",
      "rig.texas.use": "7\u201314 g; entre piedras y algas.",
      "rig.spinner.name": "Cucharilla / ondulante",
      "rig.spinner.what": "Se\xF1uelo met\xE1lico giratorio u ondulante; atrae con vibraci\xF3n y destellos.",
      "rig.spinner.use": "5\u201330 g; recogida constante o con pausas.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Imitaci\xF3n de pez r\xEDgida, flotante o de hundimiento; el babero fija la profundidad.",
      "rig.wobbler.use": "7\u201315 cm; bajo de acero para el lucio.",
      "rig.pose.name": "Boya",
      "rig.pose.what": "La boya mantiene el cebo a la profundidad elegida y se\xF1ala la picada.",
      "rig.pose.use": "Hilo fino, anzuelo peque\xF1o; asticot, gusano, pan, ma\xEDz.",
      "rig.grund.name": "Fondo / feeder",
      "rig.grund.what": "Un plomo o un comedero reposa en el fondo y el cebo espera all\xED.",
      "rig.grund.use": "Brema, carpa, lota, barbo; con engodo.",
      "rig.hegene.name": "Hegene (tren de ninfas)",
      "rig.hegene.what": "Varias ninfas peque\xF1as en una l\xEDnea, movidas despacio en vertical.",
      "rig.hegene.use": "Cor\xE9gono y salvelino; sobre todo desde barca.",
      "rig.koederfisch.name": "Pez cebo muerto",
      "rig.koederfisch.what": "Pez cebo muerto con boya o a fondo; para depredadores.",
      "rig.koederfisch.use": "Lucio, lucioperca, siluro; bajo de acero (lucio).",
      "tg.label": "Pez objetivo",
      "tg.all": "Todos",
      "why.title": "\xBFPor qu\xE9?",
      "why.best": "Mejor hora para {species} a las {time}: ",
      "why.minus": "En contra: ",
      "pot.go": "Ir a este sitio",
      "pot.calc": "Calculando\u2026",
      "rng.wind": "bueno 0\u201315",
      "rng.gust": "bueno < 30",
      "rng.rain": "bueno < 0,5 mm/h",
      "rng.water": "bueno {lo}\u2013{hi} \xB0C",
      "jr.quick": "Registro r\xE1pido",
      "jr.quickHint": "Toca una especie \u2014 hora, lugar y tiempo se guardan autom\xE1ticamente.",
      "jr.edit": "Editar",
      "jr.save": "Guardar cambios",
      "jr.added": "{species} guardado.",
      "jr.details": "A\xF1adir detalles",
      "jr.rod": "Ca\xF1a",
      "jr.rodNone": "Sin elegir",
      "jr.myRods": "Mi equipo",
      "jr.rodAdd": "A\xF1adir equipo",
      "jr.rodName": "Nombre (p. ej. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Opcional: a\xF1ade tu equipo para ver qu\xE9 ca\xF1a pesc\xF3 qu\xE9.",
      "jr.photoRemove": "Quitar foto",
      "jr.empty": "A\xFAn no hay registros. Toca una especie arriba para anotar tu primer pez.",
      "jr.byRod": "Por ca\xF1a",
      "hl.ok": "Control de datos: los {n} controles superados",
      "hl.warn": "Control de datos: {n} aviso(s) \u2014 usa con cautela los valores afectados",
      "hl.what": "Cada vez que llegan datos se comprueban rangos plausibles, actualidad y concordancia entre pron\xF3stico y medici\xF3n; los valores no v\xE1lidos se descartan. El servidor hace el mismo control cada hora.",
      "hl.device": "Controles en este dispositivo",
      "hl.server": "Control del servidor",
      "hl.serverNA": "A\xFAn no hay control del servidor disponible.",
      "hl.title": "Control de datos",
      "fd.gustFeel": "Rachas de {v} km/h \u2014 el hilo hace panza, las picadas se notan mal.",
      "fd.waves.high": "Olas estimadas ~{cm} cm ({km} km de agua libre) \u2014 dif\xEDcil desde la orilla con equipo ligero.",
      "fd.onshoreNeutral": "Viento hacia la orilla; la ventaja desaparece cuando crecen las olas.",
      "jr.blank": "Hoy sin peces",
      "jr.blankHours": "\xBFCu\xE1ntas horas?",
      "jr.blankSaved": "Jornada en blanco guardada ({h} h).",
      "jr.blankWhy": "Anota tambi\xE9n los d\xEDas en blanco: la app aprende qu\xE9 condiciones no funcionaron.",
      "jr.official": "Este diario se guarda solo en este dispositivo y no sustituye la estad\xEDstica oficial de capturas del cant\xF3n. Si el cant\xF3n exige declarar las capturas, hazlo adem\xE1s por la v\xEDa oficial.",
      "jr.officialApp": "App oficial del cant\xF3n",
      "jr.noFish": "Sin peces",
      "jr.hours": "{h} h",
      "m.layerOsm": "Muelles y puestos de pesca (OSM)",
      "m.osmFishing": "Puesto de pesca (OSM)",
      "m.osmPier": "Muelle (OSM)",
      "m.outsideCH": "Este punto parece estar fuera de Suiza.",
      "m.autoName": "Orilla de {lake}",
      "m.geoDenied": "Acceso a la ubicaci\xF3n denegado. iPhone: Ajustes \u203A Privacidad \u203A Localizaci\xF3n \u203A Safari \u203A \xABCuando se use la app\xBB.",
      "m.searchPh": "Buscar lugar o lago (p. ej. Spiez, Thunersee)",
      "m.noResult": "Sin resultados.",
      "m.canton": "Cant\xF3n {c}",
      "m.depthHere": "profundidad (swissBATHY3D)",
      "m.noDepthHere": "sin medici\xF3n aqu\xED (tierra o menos de 5 m)",
      "m.onWater": "Este punto est\xE1 en el lago, a {m} m de la orilla. Al guardarlo se mueve a la orilla m\xE1s cercana.",
      "m.addedSnapped": "A\xF1adido y seleccionado. Punto movido a la orilla m\xE1s cercana ({m} m).",
      "m.noDepthShort": "sin mapa de profundidad",
      "m.resolving": "Comprobando las fuentes de datos de este punto\u2026",
      "m.notLake": "Este punto no est\xE1 a menos de 600 m de un lago. El pron\xF3stico del tiempo funciona; agua, profundidad y normas no est\xE1n disponibles aqu\xED (r\xEDos a\xFAn no compatibles).",
      "m.hintCH": "Toca el mapa, busca un lugar o usa tu ubicaci\xF3n. Puedes guardar sitios en cualquier parte de Suiza; cada sitio muestra qu\xE9 datos hay disponibles.",
      "m.aboutCH": "Contornos de los lagos: FOEN/swisstopo VECTOR25. Profundidad: swisstopo swissBATHY3D (22 lagos medidos, solo por debajo de ~5 m). Temperatura del agua: Eawag Alplakes (modelo 3D o 1D). Nivel: FOEN. Viento medido: estaci\xF3n de MeteoSuiza m\xE1s cercana.",
      "m.osmNote": "Los puntos naranjas son datos comunitarios de OpenStreetMap (muelles, puestos de pesca). Acceso y permiso de pesca no verificados \u2014 compru\xE9balo en el sitio.",
      "rg.lake": "Lago",
      "rg.max": "profundidad m\xE1x. {m} m",
      "rg.noLake": "No hay lago cerca",
      "rg.forecast": "Pron\xF3stico del tiempo",
      "rg.forecastV": "MeteoSuiza ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Viento medido",
      "rg.windV": "Estaci\xF3n {name} \xB7 {km} km",
      "rg.windNone": "Ninguna estaci\xF3n a menos de 30 km \u2014 solo pron\xF3stico",
      "rg.water": "Temperatura del agua",
      "rg.water3d": "Modelo 3D de Eawag (para este punto)",
      "rg.water1d": "Modelo 1D de Eawag (media del lago)",
      "rg.waterNone": "No hay modelo para este lago",
      "rg.level": "Nivel del agua",
      "rg.levelV": "Medici\xF3n FOEN \xB7 {name}",
      "rg.levelNominal": "No medido \u2014 nominal {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Mapa de profundidad",
      "rg.depthYes": "swissBATHY3D disponible",
      "rg.depthNo": "No hay profundidad medida para este punto",
      "rg.shore": "Orientaci\xF3n de la orilla",
      "rg.shoreV": "mira al lago a {deg}\xB0 (seg\xFAn el contorno)",
      "rg.rules": "Normas de pesca",
      "rg.rulesYes": "Comprobadas en la fuente ({stand})",
      "rg.rulesNo": "A\xFAn no verificadas en la app \u2014 sigue las normas cantonales",
      "bs.title": "Mejores puestos de orilla en este lago",
      "bs.pier": "Muelle",
      "bs.shore": "Orilla de {lake}",
      "bs.shoreShort": "Orilla",
      "bs.depth": "{d} m al alcance del lance",
      "bs.faces": "mira al {dir}",
      "bs.none": "No se pudo calcular ning\xFAn puesto de orilla adecuado para esta hora.",
      "bs.note": "Calculado para la hora elegida: orientaci\xF3n de la orilla y recorrido del viento sobre el lago (olas) seg\xFAn el contorno, profundidad swissBATHY3D si existe, pron\xF3stico del tiempo. Los muelles proceden de OpenStreetMap. Acceso, terrenos privados, zonas protegidas y permiso para pescar desde muelles no verificados \u2014 compru\xE9balo en el sitio.",
      "cp.0": "norte",
      "cp.1": "nordeste",
      "cp.2": "este",
      "cp.3": "sudeste",
      "cp.4": "sur",
      "cp.5": "sudoeste",
      "cp.6": "oeste",
      "cp.7": "noroeste",
      "lr.conflict": "Fuentes contradictorias",
      "lr.closedNow": "En veda ahora",
      "lr.noMin": "sin talla m\xEDnima",
      "lr.noClosed": "sin veda",
      "lr.perDay": "{n} al d\xEDa",
      "lr.noLimit": "sin cupo diario",
      "lr.source": "Fuente oficial",
      "lr.notes": "Notas de la fuente (texto original)",
      "lr.notesHint": "Citas del texto oficial y notas de investigaci\xF3n; en parte en alem\xE1n/ingl\xE9s, sin traducir.",
      "lr.hAny": "Sin l\xEDmite horario en la fuente",
      "lr.hWindow": "Permitido {s1}\u2013{s2} en horario de verano \xB7 {w1}\u2013{w2} en horario de invierno",
      "lr.hSun": "Desde {b} min antes del amanecer hasta {a} min despu\xE9s del atardecer",
      "lr.hSun0": "Del amanecer al atardecer",
      "lr.hBan": "{f}\u2013{to}: prohibido {a}\u2013{b}",
      "lr.hBanAll": "Todo el a\xF1o: prohibido {a}\u2013{b}",
      "lr.hours": "Horario",
      "lr.hoursNA": "No se encontr\xF3 norma horaria para este lago en la fuente.",
      "lr.hoursApp": "la app marca estas horas como \xABno permitido\xBB",
      "lr.free": "Orilla sin licencia",
      "lr.freeYes": "Libre (con condiciones)",
      "lr.freeNo": "Licencia obligatoria",
      "lr.freeNA": "No verificado",
      "lr.patent": "Licencia",
      "lr.buy": "P\xE1gina oficial de venta",
      "lr.sanaYes": "Obligatorio",
      "lr.sanaNo": "No obligatorio",
      "lr.sanaNA": "Depende de la licencia / no verificado",
      "lr.gear": "Normas de equipo",
      "lr.open": "Puntos abiertos ({n})",
      "lr.sources": "Fuentes ({n})",
      "lr.disclaimer": "Valores tomados de textos oficiales y mostrados con su fuente (investigaci\xF3n 04.11.2026). Siempre prevalece el texto vigente del cant\xF3n; las zonas protegidas y vedadas (mapas) no se incluyen aqu\xED.",
      "lr.notInApp": "Las normas de {lake} a\xFAn no est\xE1n verificadas en la app. Lee la p\xE1gina de pesca del cant\xF3n antes de pescar.",
      "lr.noLakeHere": "El sitio elegido no est\xE1 en un lago.",
      "lr.federal": "Base federal (toda Suiza)",
      "lr.federalText": "VBGF: la anguila (Aal) y la nase (Nase) no se pueden capturar. Certificado de competencia SaNa obligatorio para licencias anuales. Peces cebo vivos solo donde el cant\xF3n lo permite; anzuelos con muerte solo para titulares de SaNa y solo donde el cant\xF3n lo permite. Tallas m\xEDnimas: trucha 35 cm (lagos grandes por debajo de 800 m, en otros 22), salvelino 22, cor\xE9gono 25, t\xEDmalo 28 cm \u2014 los cantones pueden ser m\xE1s estrictos.",
      "leg.lakeNoneCH": "No hay normas verificadas en la app para este sitio \u2014 sigue las normas cantonales.",
      "sg.presentSrc": "Especies registradas en este lago ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Lista de especies de este lago no verificada. Se muestran las especies citadas en las normas cantonales \u2014 eso no significa que vivan en el lago.",
      "sg.notCaught": "no capturado en el muestreo",
      "sg.rulesFrom": "Normas: {lake} ({stand}). Detalles y fuentes: {path}.",
      "w.title": "Sabe cu\xE1ndo pican.",
      "w.lead": "Valoraci\xF3n hora a hora para tu orilla en Suiza \u2014 datos oficiales, con fuentes.",
      "w.b1": "Franjas: viento, rachas, olas, lluvia, luz y presi\xF3n valorados juntos",
      "w.b2": "Mediciones: estaci\xF3n de MeteoSuiza m\xE1s cercana, nivel FOEN, temperatura del agua Eawag",
      "w.b3": "Mapa de profundidad (swissBATHY3D) y los mejores puestos de orilla del lago",
      "w.b4": "Normas con fuente oficial para 36 lagos; lo no verificado se marca claramente",
      "w.gps": "Usar mi ubicaci\xF3n",
      "w.map": "Elegir en el mapa o por nombre",
      "w.skip": "Seguir con el sitio de ejemplo (Au, lago de Z\xFArich)",
      "w.noLakeNear": "No hay lago a menos de 600 m. Elige una orilla en el mapa.",
      "w.honest": "La puntuaci\xF3n de picada es una estimaci\xF3n, no una garant\xEDa. Siempre prevalecen las normas vigentes del cant\xF3n.",
      "d.noteNoLake": "Este punto no est\xE1 en la orilla de un lago: solo vale el pron\xF3stico del tiempo.",
      "d.noteNoRules": "{lake}: normas y lista de especies no verificadas en la app. La puntuaci\xF3n usa el tiempo y la orientaci\xF3n de la orilla; especies supuestas perca/lucio.",
      "d.noteNoSpecies": "{lake}: el texto oficial no tiene normas por especie y la lista de especies no est\xE1 verificada. Puntuaci\xF3n calculada suponiendo perca/lucio.",
      "d.noteSpecies": "La lista de especies de este lago no se basa en un muestreo (especies de las normas cantonales).",
      "d.dayOver": "Hoy ya no quedan horas permitidas",
      "d.dayClosed": "Ninguna hora permitida este d\xEDa",
      "dayT.window": "Una franja buena corta",
      "rng.rainMax": "m\xE1x. {max} mm/h",
      "lr.oldText": "Nota: el texto oficial m\xE1s reciente encontrado es de {stand} (antes de 2024). Puede existir una versi\xF3n m\xE1s nueva \u2014 compru\xE9balo con el cant\xF3n.",
      "set.theme": "Tema de color",
      "th.alpine": "Ma\xF1ana alpina",
      "th.lagoon": "Laguna",
      "th.sunset": "Atardecer",
      "th.glacier": "Glaciar",
      "th.classic": "Cl\xE1sico",
      "set.title": "Ajustes",
      "nav.go": "C\xF3mo llegar",
      "tr.title": "Presi\xF3n y viento \xB7 3 d\xEDas",
      "tr.hint": "Toca o desliza sobre el gr\xE1fico para ver los valores.",
      "set.lang": "Idioma",
      "rules.protected": "Protegido",
      "t.length": "Longitud",
      "t.cast": "Acci\xF3n de lance",
      "t.suits": "Apta para: {list}",
      "t.note": "No superes la acci\xF3n de lance m\xE1xima; usa siempre bajo de acero para el lucio.",
      "v.title": "Control del pron\xF3stico (frente a la medici\xF3n de W\xE4denswil)",
      "v.loading": "Cargando\u2026",
      "v.err": "Datos de control no disponibles: {e}",
      "v.empty": "A\xFAn no hay datos suficientes ({s} pron\xF3sticos, {o} mediciones). Los datos se recogen cada hora.",
      "v.model": "Modelo",
      "v.lead": "Antelaci\xF3n",
      "v.mae": "Error medio",
      "v.bias": "Sesgo",
      "v.dir": "Error de direcci\xF3n",
      "v.note": "Error = pron\xF3stico \u2212 medici\xF3n (km/h). El error de direcci\xF3n es circular; se excluyen horas por debajo de 3,6 km/h. La estaci\xF3n en tierra no representa exactamente el puerto.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Fuentes de datos",
      "s.labels": "Cada valor lleva su origen: Medido \xB7 Pron\xF3stico \xB7 Modelo \xB7 Calculado \xB7 Regla pr\xE1ctica \xB7 Hist\xF3rico \xB7 Sin datos. Los datos que faltan nunca se inventan.",
      "s.version": "Versi\xF3n {v} \xB7 build {d}",
      "moon.0": "Luna nueva",
      "moon.1": "Luna creciente",
      "moon.2": "Cuarto creciente",
      "moon.3": "Gibosa creciente",
      "moon.4": "Luna llena",
      "moon.5": "Gibosa menguante",
      "moon.6": "Cuarto menguante",
      "moon.7": "Luna menguante",
      "rod.bigl": "Carbono Toray 40T \xB7 carrete 2000, freno 6 kg, 5+1 rodamientos \xB7 trenzado 8 hebras 0,14 mm",
      "rod.wxm": "Carbono 30T + 24T, acci\xF3n moderate fast \xB7 10 anillas Seaguide \xB7 carrete 4000, freno 9 kg, 5,2:1",
      "rod.biglFor": "Jig para perca, drop shot, Carolina, Texas, jig ligero para lucioperca",
      "rod.wxmFor": "Jigs pesados, lucioperca, se\xF1uelos para lucio (con bajo de acero)",
      "ta.title": "Objetivo: {species}",
      "ta.compare": "\xBFA qu\xE9 pez ir hoy?",
      "ta.compareNote": "Toca \u2192 an\xE1lisis detallado de ese pez. La puntuaci\xF3n es una regla pr\xE1ctica.",
      "ta.noWindow": "ninguna franja claramente buena",
      "ta.verdict": "Valoraci\xF3n",
      "ta.peak": "mejor a las {time} ({s})",
      "ta.when": "Horas buenas",
      "ta.depth": "Profundidad",
      "ta.depthV": "en esta temporada normalmente {a}\u2013{b} m de d\xEDa, {c}\u2013{d} m al amanecer/anochecer",
      "ta.reachOk": "aqu\xED se alcanzan ~{d} m al lance",
      "ta.reachNo": "aqu\xED solo ~{d} m al lance \u2014 elige una orilla/un muelle m\xE1s profundo",
      "ta.reachNA": "profundidad de este punto no medida",
      "ta.waterIn": "en el rango preferido ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "por debajo del rango preferido ({lo}\u2013{hi} \xB0C) \u2014 recoge despacio",
      "ta.waterWarm": "por encima del rango preferido ({lo}\u2013{hi} \xB0C) \u2014 pesca m\xE1s hondo",
      "ta.legal": "Norma",
      "ta.note": "Los rangos de profundidad y temperatura son experiencia general de pesca (regla pr\xE1ctica), no medidos para este lago.",
      "tech.e-jig": "Jig (vinilo)",
      "techS.e-jig": "Vinilo 5\u20137 cm, cabeza plomada 5\u201312 g, anzuelo #2\u20131/0",
      "techR.e-jig": "D\xE9jalo tocar fondo, 1\u20132 saltos cortos, de nuevo al fondo; la mayor\xEDa de picadas llegan en la ca\xEDda.",
      "techW.e-jig": "El m\xE9todo para todo el a\xF1o; piedras, escalones y cortados.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Plomo 7\u201314 g abajo, anzuelo #4\u2013#1 20\u201350 cm por encima, vinilo fino 5\u20138 cm",
      "techR.e-dropshot": "Plomo en el fondo; haz vibrar el se\xF1uelo en el sitio, arrastra unos cm, pausas largas.",
      "techW.e-dropshot": "Agua fr\xEDa y puntos profundos y tranquilos; de los mejores para la perca en invierno.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "Plomo corredizo 10\u201320 g + cuenta + emerill\xF3n, bajo de fluorocarbono 60\u2013100 cm, vinilo 5\u20137 cm",
      "techR.e-carolina": "Arrastra despacio por el fondo con pausas; el se\xF1uelo flota tras el plomo.",
      "techW.e-carolina": "Con viento y para buscar en fondos llanos amplios.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "Plomo bala 7\u201314 g, anzuelo offset escondido en el vinilo (antienganche)",
      "techR.e-texas": "Saltos cortos entre piedras y algas, por encima de los obst\xE1culos.",
      "techW.e-texas": "Verano y oto\xF1o, zonas someras con algas y piedras.",
      "tech.e-spinner": "Cucharilla / peque\xF1a ondulante",
      "techS.e-spinner": "Cucharilla talla 1\u20133 u ondulante 5\u201312 g",
      "techR.e-spinner": "Recogida regular con cambios de ritmo; la pala debe girar.",
      "techW.e-spinner": "Perca activa en agua templada; orilla somera, ma\xF1ana y tarde.",
      "tech.e-crank": "Peque\xF1o crankbait",
      "techS.e-crank": "Crankbait 4\u20137 cm de poca o media profundidad",
      "techR.e-crank": "Recogida regular, toca las piedras, pausas cortas.",
      "techW.e-crank": "Agua templada, zonas someras y bordes.",
      "tech.e-pose": "Boya + lombriz",
      "techS.e-pose": "Boya fina (peso de lance 7\u201312 g), anzuelo #8\u2013#12, lombriz o asticot justo sobre el fondo",
      "techR.e-pose": "Deja el cebo quieto; cuando la boya se hunda, espera unos segundos y clava.",
      "techW.e-pose": "Cebo natural; funciona tambi\xE9n con agua fr\xEDa y tiempo calmo.",
      "tech.z-jig": "Jig (lucioperca)",
      "techS.z-jig": "Vinilo 10\u201312 cm, cabeza plomada 14\u201328 g",
      "techR.z-jig": "Paso a paso tocando fondo: 2 vueltas de carrete, d\xE9jalo caer; las picadas llegan en la ca\xEDda.",
      "techW.z-jig": "Cortados profundos, tarde y noche; mejor \xE9poca el oto\xF1o.",
      "tech.z-dropshot": "Drop shot (lucioperca)",
      "techS.z-dropshot": "Plomo 10\u201320 g, anzuelo #1\u20132/0, vinilo fino 7\u201310 cm, bajo 30\u201360 cm",
      "techR.z-dropshot": "Mu\xE9velo muy despacio en el sitio, pausas largas.",
      "techW.z-dropshot": "Agua fr\xEDa, lucioperca profundo durante el d\xEDa.",
      "tech.z-wobbler": "Minnow fino (noche)",
      "techS.z-wobbler": "Minnow fino 9\u201313 cm de poca profundidad",
      "techR.z-wobbler": "Recogida muy lenta y regular a lo largo de la orilla somera.",
      "techW.z-wobbler": "De noche y al anochecer el lucioperca sube a lo somero; \xE9poca templada.",
      "tech.z-deadbait": "Pez muerto (fondo)",
      "techS.z-deadbait": "Pez cebo muerto, plomo corredizo 15\u201330 g, bajo de fluorocarbono, anzuelo #1\u20132/0",
      "techR.z-deadbait": "D\xE9jalo en el fondo con el hilo flojo; en la picada da unos segundos.",
      "techW.z-deadbait": "Tarde y noche, agua fr\xEDa; las normas sobre pez cebo cambian seg\xFAn el lago.",
      "tech.h-shad": "Vinilo grande (lucio)",
      "techS.h-shad": "Vinilo 10\u201318 cm, cabeza plomada 15\u201330 g, bajo de acero",
      "techR.h-shad": "Tocando fondo u ondulando a media agua, con pausas.",
      "techW.h-shad": "Oto\xF1o e invierno, cortados m\xE1s profundos.",
      "tech.h-spinner": "Cucharilla / ondulante (lucio)",
      "techS.h-spinner": "Cucharilla grande talla 4\u20135 u ondulante 15\u201330 g, bajo de acero",
      "techR.h-spinner": "Regular junto al borde de algas, con alg\xFAn tir\xF3n.",
      "techW.h-spinner": "\xC9poca templada, orilla somera con algas.",
      "tech.h-jerk": "Jerkbait / minnow",
      "techS.h-jerk": "Jerkbait o minnow 10\u201315 cm, bajo de acero",
      "techR.h-jerk": "Tirones r\xEDtmicos y pausas; la mayor\xEDa de picadas llegan en la pausa.",
      "techW.h-jerk": "Final de primavera y oto\xF1o, bordes someros.",
      "tech.h-deadbait": "Pez muerto (boya)",
      "techS.h-deadbait": "Pez cebo muerto bajo boya, bajo de acero, montaje con poteras",
      "techR.h-deadbait": "D\xE9jalo junto al borde de algas; cuando la boya se vaya, espera un poco y clava.",
      "techW.h-deadbait": "Agua fr\xEDa e invierno; las normas sobre pez cebo cambian seg\xFAn el lago.",
      "tk.r.tooShallow": "Solo ~{d} m al alcance del lance: este m\xE9todo necesita al menos {need} m.",
      "tk.r.deepShallowLure": "~{d} m de fondo: este se\xF1uelo somero solo funciona en el borde.",
      "tk.r.deepGood": "~{d} m de profundidad al alcance: bueno para un m\xE9todo de fondo.",
      "tk.r.coldSlow": "Agua {t} \xB0C: peces lentos, la presentaci\xF3n lenta tiene ventaja.",
      "tk.r.coldFast": "Agua {t} \xB0C: los se\xF1uelos r\xE1pidos rinden poco en agua fr\xEDa.",
      "tk.r.coolSlow": "Agua {t} \xB0C: la presentaci\xF3n lenta es algo mejor.",
      "tk.r.coolFast": "Agua {t} \xB0C: algo fr\xEDa para se\xF1uelos r\xE1pidos.",
      "tk.r.warmFast": "Agua {t} \xB0C: peces activos, los se\xF1uelos r\xE1pidos funcionan.",
      "tk.r.warmSlow": "Agua {t} \xB0C: la presentaci\xF3n muy lenta hace menos falta en agua templada.",
      "tk.r.noTemp": "Temperatura del agua desconocida: no valorada.",
      "tk.r.windHard": "Viento {w} km/h: control del hilo dif\xEDcil con este m\xE9todo.",
      "tk.r.windGood": "Viento {w} km/h: un m\xE9todo pesado de fondo aguanta bien el viento.",
      "tk.r.calmFinesse": "Calma: ideal para una presentaci\xF3n fina.",
      "tk.r.nightMethod": "Oscuridad: es un m\xE9todo nocturno.",
      "tk.r.nightOnly": "De d\xEDa: este m\xE9todo funciona a oscuras.",
      "tk.r.lightBad": "D\xE9bil con esta luz: los se\xF1uelos visuales sirven poco de noche.",
      "tk.r.lowLight": "Poca luz: buen momento para se\xF1uelos en movimiento.",
      "tk.r.season": "M\xE9todo conocido y eficaz en esta estaci\xF3n.",
      "tk.r.baitRule": "Pez cebo: el vivo est\xE1 prohibido en muchos lagos y el muerto tambi\xE9n est\xE1 regulado; consulta las normas del lago.",
      "tk.alts": "Otros m\xE9todos adecuados",
      "bd.all": "Ver los {n} logros",
      "cm.todayOne": "1 captura hoy",
      "cm.foryou": "Para ti",
      "cm.todayT": "\xBFD\xF3nde pican ahora?",
      "cm.todayN": "{n} capturas hoy",
      "cm.question": "Pregunta",
      "cm.answer": "Responder",
      "cm.reply": "Responder",
      "cm.replyingTo": "Respuesta a {name}",
      "cm.kindCatch": "Captura",
      "cm.kindQ": "Pregunta a todos",
      "cm.qLabel": "Tu pregunta",
      "cm.qPh": "p. ej. \xBFQu\xE9 funciona ahora para la perca en {lake}?",
      "cm.qSend": "Preguntar",
      "cm.qShort": "Escribe tu pregunta con m\xE1s detalle (m\xEDn. 8 caracteres).",
      "cm.act.reply": "{name} te respondi\xF3:",
      "cm.act.mention": "{name} te mencion\xF3:",
      "cm.act.post": "{name} comparti\xF3 una captura",
      "n.social": "Comunidad: Petri Heil, comentarios, seguidores (m\xE1x. 2 al d\xEDa)",
      "push.s.title": "Comunidad Bisszyt",
      "push.s.likes": "{n}\xD7 Petri Heil para tu captura",
      "push.s.comments": "{n} comentarios nuevos",
      "push.s.follows": "{n} seguidores nuevos",
      "push.s.post1": "{name} comparti\xF3 una captura",
      "push.s.posts": "{n} capturas nuevas de quienes sigues",
      "bd.title": "Logros ({n}/{all})",
      "bd.records": "Tus r\xE9cords",
      "bd.patterns": "Tus patrones",
      "bd.first": "Primera captura",
      "bd.first.d": "\xA1Petri Heil, el comienzo!",
      "bd.fish10": "10 peces",
      "bd.fish10.d": "Dos d\xEDgitos.",
      "bd.fish50": "50 peces",
      "bd.fish50.d": "Pescador de orilla curtido.",
      "bd.species3": "3 especies",
      "bd.species3.d": "Vers\xE1til.",
      "bd.species5": "5 especies",
      "bd.species5.d": "Coleccionista de especies.",
      "bd.days10": "10 d\xEDas de pesca",
      "bd.days10.d": "La constancia paga.",
      "bd.days30": "30 d\xEDas de pesca",
      "bd.days30.d": "El lago te conoce.",
      "bd.early": "Madrugador",
      "bd.early.d": "Captura antes de las 7.",
      "bd.late": "Pescador nocturno",
      "bd.late.d": "Captura despu\xE9s de las 20.",
      "bd.bigEgli": "Perca 30 cm+",
      "bd.bigEgli.d": "\xA1Un ejemplar!",
      "bd.bigHecht": "Lucio 70 cm+",
      "bd.bigHecht.d": "\xA1Respeto!",
      "bd.bigZander": "Lucioperca 60 cm+",
      "bd.bigZander.d": "Maestro del ojo de cristal.",
      "bd.honest": "Diario honesto",
      "bd.honest.d": "5 d\xEDas sin captura anotados: as\xED aprende m\xE1s la app.",
      "bd.photos": "Fot\xF3grafo",
      "bd.photos.d": "5 capturas con foto.",
      "bite.more": "M\xE1s: por qu\xE9, alternativas, normas",
      "cm.postGone": "Esta publicaci\xF3n ya no est\xE1 disponible.",
      "cm.blocked": "Bloqueado \u2013 ya no ver\xE1s a esta persona.",
      "cm.activity": "Actividad",
      "cm.following": "Siguiendo",
      "cm.allFish": "Todos los peces",
      "cm.top": "Capturas de la semana",
      "cm.followEmpty": "A\xFAn vac\xEDo. Toca un perfil \u2192 \xABSeguir\xBB para ver aqu\xED sus capturas.",
      "cm.rulesT": "Normas de la comunidad",
      "cm.rule1": "Solo fotos propias y capturas reales.",
      "cm.rule2": "Respeto: sin insultos, odio ni acoso \u2013 tolerancia cero.",
      "cm.rule3": "Respeta vedas, tallas m\xEDnimas y la ley de pesca \u2013 nada de publicaciones con infracciones.",
      "cm.rule4": "Sin publicidad, spam ni datos privados de otros.",
      "cm.rule5": "Denuncia con \xAB\xB7\xB7\xB7\xBB: revisamos las denuncias en 24 horas y eliminamos contenidos y cuentas que incumplen las normas. Puedes bloquear a cualquiera.",
      "cm.rulesOk": "Acepto",
      "cm.water": "Agua",
      "cm.air": "Aire",
      "cm.wind": "Viento",
      "cm.linkCopied": "Enlace copiado",
      "cm.share": "Compartir",
      "cm.block": "Bloquear",
      "cm.unblock": "Desbloquear",
      "cm.blockedInfo": "Has bloqueado a esta persona.",
      "cm.offensive": "Sin insultos, por favor \u2013 el texto no se envi\xF3.",
      "cm.catches": "capturas",
      "cm.followers": "seguidores",
      "cm.followingN": "siguiendo",
      "cm.follow": "Seguir",
      "cm.unfollow": "Siguiendo \u2713",
      "cm.noActivity": "Nada a\xFAn. Comparte una captura \u2013 aqu\xED ver\xE1s Petri Heil, comentarios y seguidores.",
      "cm.act.like": "{name} dice Petri Heil",
      "cm.act.comment": "{name} coment\xF3:",
      "cm.act.follow": "{name} empez\xF3 a seguirte",
      "cm.method": "M\xE9todo",
      "cm.condAdd": "Mostrar condiciones",
      "set.support": "Ayuda y contacto",
      "set.supportB": "\xBFPreguntas, errores o un problema en la comunidad? Escr\xEDbenos.",
      "sp.Nase": "Nase",
      "sp.Aal": "Anguila",
      "sp.Regenbogenforelle": "Trucha arco\xEDris",
      "am.title": "Mi pesca",
      "am.intro": "Para que cada consejo encaje contigo: con o sin licencia, tus m\xE9todos, tus peces, tus ca\xF1as.",
      "am.open": "Ajustar mi pesca (licencia, m\xE9todos, ca\xF1as)",
      "am.permitT": "Licencia",
      "am.permitQ": "En el {lake} pesco:",
      "am.patent": "con licencia",
      "am.free": "sin licencia",
      "am.unknown": "no lo s\xE9",
      "am.withPatent": "con licencia",
      "am.withoutPatent": "sin licencia (pesca libre)",
      "am.onlyPatent": "En el {lake} solo se puede pescar con licencia (no hay pesca libre para adultos).",
      "am.freeUnclear": "Los textos oficiales no dejan claro si se puede pescar sin licencia en el {lake} (no verificado). Por eso contamos con licencia.",
      "am.buy": "Comprar licencia para el {lake}",
      "am.f.rods": "como m\xE1ximo {n} ca\xF1a",
      "am.f.barbless": "anzuelo simple sin muerte",
      "am.f.float": "flotador fijo obligatorio",
      "am.f.noLures": "sin se\xF1uelos artificiales (ni vinilo, jig, cucharilla, pez artificial)",
      "am.f.luresUnverified": "se\xF1uelos artificiales: no regulados en el texto oficial (no verificado) \u2013 sin licencia no los recomendamos",
      "am.f.noBaitfish": "sin peces cebo",
      "am.f.flies": "moscas permitidas",
      "am.f.card": "hace falta la tarjeta gratuita de pesca libre",
      "am.freeRulesHere": "Sin licencia en el {lake}:",
      "am.hidden": "Ocultos: {n}",
      "am.hiddenFree": "aqu\xED no permitido sin licencia",
      "am.hiddenUnverified": "no verificado sin licencia",
      "am.noneFree": "Sin licencia no queda en el {lake} ning\xFAn m\xE9todo seguro y permitido para el {species}.",
      "am.noneMethod": "Con los m\xE9todos elegidos no hay montaje adecuado para el {species}.",
      "am.tryEgli": "Consejo: la perca con cebo natural (lombriz bajo flotador) se pesca sin licencia; elige perca como pez objetivo arriba.",
      "am.yourRod": "Encaja con tu ca\xF1a: {rod}",
      "am.methodsT": "\xBFCon qu\xE9 pescas?",
      "am.m.natural": "Cebo natural",
      "am.md.natural": "Lombriz, asticot, masa \u2013 con flotador o a fondo",
      "am.m.soft": "Vinilo & jig",
      "am.md.soft": "Cabeza plomada con vinilo",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Se\xF1uelos duros",
      "am.md.hard": "Cucharilla, pez artificial, jerkbait",
      "am.m.deadbait": "Pez cebo",
      "am.md.deadbait": "pez cebo muerto (donde se permita)",
      "am.targetsT": "Tus peces en el {lake}",
      "am.noScore": "Para este pez a\xFAn no calculamos la hora de picada; las normas se aplican igualmente.",
      "am.rodsT": "Mis ca\xF1as",
      "am.rodsB": "Con el peso de lance, Bisszyt te dice qu\xE9 ca\xF1a usar hoy.",
      "am.from": "de g",
      "am.to": "a g",
      "am.private": "Todo aqu\xED se queda en tu m\xF3vil y nadie lo ve.",
      "tech.e-grund": "Montaje a fondo + lombriz",
      "techS.e-grund": "Plomo corredizo 10\u201325 g, bajo 50\u201380 cm, anzuelo simple n.\xBA 8\u201310, lombriz o asticot a fondo",
      "techR.e-grund": "Espera con el hilo algo tenso; con toques peque\xF1os suelta hilo un momento y luego clava.",
      "techW.e-grund": "Cebo natural a fondo; bien con viento y agua profunda cerca de la orilla.",
      "gate.tomorrow": "ma\xF1ana",
      "w.start": "Vamos",
      "w.step": "Paso {n} de 3",
      "w.free": "Sin cuenta y sin tarjeta: pru\xE9balo sin m\xE1s.",
      "w.invited": "Invitaci\xF3n activa (c\xF3digo {code}): con tu primer pago recibes CHF 5 de cr\xE9dito para equipo.",
      "w.spotT": "\xBFD\xF3nde pescas?",
      "w.spotB": "Buscamos la orilla m\xE1s cercana y calculamos al instante con los datos en directo de all\xED.",
      "w.fishT": "\xBFQu\xE9 pescas?",
      "w.fishB": "Primero te mostramos horas y montajes para este pez. Puedes cambiarlo cuando quieras.",
      "w.fishAll": "Todo lo que pique",
      "w.nameL": "\xBFC\xF3mo te llamamos? (opcional)",
      "w.namePh": "Nombre",
      "w.go": "Ver mi hora de picada",
      "w.nameWhy": "Solo tu nombre, para que Bisszyt te salude. Se queda en tu m\xF3vil.",
      "tour.hi": "\xA1Hola, {name}!",
      "tour.1t": "Esta es tu puntuaci\xF3n de picada.",
      "tour.1b": "De 0 a 100: lo bien que pican hoy en tu sitio. Viento, presi\xF3n, luz, temperatura del agua y vedas ya est\xE1n incluidos.",
      "tour.2t": "Las mejores horas",
      "tour.2b": "Verde significa: adelante. Toca un d\xEDa o una hora para ver por qu\xE9.",
      "tour.3t": "Qu\xE9 va en la ca\xF1a",
      "tour.3b": "El montaje adecuado a la temperatura del agua, el viento y el pez, con peso, profundidad y ritmo. Se acab\xF3 adivinar en la orilla.",
      "tour.4t": "Qu\xE9 profundidad hay delante",
      "tour.4b": "El perfil de profundidad desde la orilla hacia el lago: ves cu\xE1nto lanzar para llegar al cortado.",
      "tour.5t": "Capturas de toda Suiza",
      "tour.5b": "En la comunidad ves lo que otros pescaron hoy y ense\xF1as tu propia captura.",
      "tour.6t": "No vuelvas a perderte la mejor hora",
      "tour.6b": "Te avisamos la tarde antes de un buen d\xEDa y de las tormentas, con tu nombre y sin publicidad.",
      "tour.home": "Consejo: en Safari toca Compartir \u203A \xABA\xF1adir a pantalla de inicio\xBB. As\xED Bisszyt se abre como una app y puede avisarte antes de la mejor hora.",
      "tour.next": "Siguiente",
      "tour.skip": "Saltar",
      "tour.done": "Vamos",
      "tour.later": "M\xE1s tarde",
      "tour.notif": "S\xED, av\xEDsame",
      "tour.notifFail": "No se pudieron activar las notificaciones. Las encontrar\xE1s en Ajustes.",
      "trial.inviteT": "{name}, prueba Bisszyt gratis {n} d\xEDas",
      "trial.inviteT0": "Prueba Bisszyt gratis {n} d\xEDas",
      "trial.used": "Has usado Bisszyt {n} d\xEDas.",
      "trial.catches": "En tu diario: {n}.",
      "trial.inviteB": "Hoy CHF 0. Despu\xE9s desde {y} al mes (plan anual). Te avisamos 2 d\xEDas antes del final; cancelas con un toque.",
      "trial.preview": "Todo sigue abierto {n} d\xEDas m\xE1s, incluso sin prueba.",
      "trial.preview1": "Hoy todo sigue abierto sin prueba.",
      "trial.inviteBtn": "Ver la prueba gratis de {n} d\xEDas",
      "gate.kickerName": "\xA1Gr\xFCezi, {name}! Hoy en tu sitio:",
      "gate.keep": "Con la prueba gratis todo sigue sin cortes.",
      "pro.terms": "La prueba dura {n} d\xEDas; si cancelas antes, no pagas nada. La suscripci\xF3n se renueva autom\xE1ticamente y se puede cancelar en cualquier momento: en Bisszyt en Ajustes \u203A Bisszyt Pro \u203A Gestionar suscripci\xF3n (si la compraste en el App Store o en Google Play, all\xED).",
      "push.stormTitleS": "{spot}: aviso de tormenta",
      "push.stormN": "{name}, atenci\xF3n: {what} hacia las {hour}:00.",
      "push.dailyTitleS": "Ma\xF1ana: {spot}",
      "push.dailyN": "{name}, ma\xF1ana lo mejor hacia las {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, las notificaciones funcionan \u2713",
      "mail.subject": "Tu enlace de acceso a Bisszyt",
      "mail.body": "Toca el bot\xF3n para entrar en Bisszyt. El enlace vale 15 minutos y una sola vez.",
      "mail.button": "Entrar en Bisszyt",
      "mail.ignore": "\xBFNo lo pediste? Ignora este correo.",
      "cm.emailLabel": "Correo",
      "cm.emailSend": "Enviar enlace",
      "cm.emailSent": "Enlace enviado. Abre el correo en este dispositivo y toca el bot\xF3n.",
      "cm.emailFail": "No se pudo enviar. Int\xE9ntalo m\xE1s tarde.",
      "cm.emailMany": "Demasiados intentos. Int\xE9ntalo en 15 minutos.",
      "cm.or": "o",
      "cm.loginOk": "Has iniciado sesi\xF3n.",
      "cm.loginBad": "Este enlace ha caducado o ya se us\xF3.",
      "shop.payMixed": "Pagar: {w} monedero + {c} tarjeta",
      "adm.st.new": "Nuevo",
      "adm.st.ordered": "Pedido",
      "adm.st.shipped": "Enviado",
      "adm.st.cancelled": "Cancelado",
      "trial.ends": "Tu prueba gratis termina el {day}; despu\xE9s empieza la suscripci\xF3n: {price}. Si no la quieres, puedes cancelar hoy.",
      "pro.tl.day5B": "Te lo recordamos en la app 2 d\xEDas antes del final",
      "ch.made": "Hecha para los lagos suizos",
      "cm.allCH": "Toda Suiza",
      "cm.emptyFeed": "A\xFAn no hay publicaciones. \xA1Comparte la primera captura!",
      "cm.like": "Petri Heil",
      "cm.comments": "Comentarios",
      "cm.showComments": "Comentarios ({n})",
      "cm.loadMore": "Cargar m\xE1s",
      "cm.featured": "Perfil destacado",
      "cm.menu": "Opciones",
      "cm.noComments": "A\xFAn no hay comentarios. Escribe el primero.",
      "cm.writeComment": "Escribe un comentario\u2026",
      "cm.send": "Enviar",
      "cm.noPosts": "A\xFAn no hay publicaciones.",
      "cm.caption": "Descripci\xF3n",
      "cm.captionPh": "\xBFC\xF3mo la pescaste? Cebo, hora, tiempo\u2026",
      "cm.length": "Longitud (cm)",
      "jr.shareCommunity": "Compartir en la comunidad",
      "im.title": "Invitar compensa: la cuenta",
      "im.friends": "Amigos",
      "im.monthlyPlan": "Plan mensual",
      "im.yearlyPlan": "Plan anual",
      "im.sets": "Ejemplo: 10 amigos en el plan mensual equivalen a {n} sets de drop shot de {set} al a\xF1o.",
      "im.note": "15 % por pago: {m} en el mensual, {y} en el anual. Solo cuando tu amigo paga de verdad.",
      "adm.orders": "Pedidos ({n})",
      "adm.none": "Todav\xEDa no hay pedidos.",
      "shop.walletHas": "En tu monedero: {v}",
      "shop.payWallet": "Pagar con el monedero: {v}",
      "shop.ordered": "Pedido recibido. Lo pedimos en Decathlon y lo enviamos a tu direcci\xF3n.",
      "shop.orderFail": "No se pudo hacer el pedido. Revisa la direcci\xF3n e int\xE9ntalo de nuevo.",
      "shop.a.name": "Nombre y apellidos",
      "shop.a.street": "Calle y n\xFAmero",
      "shop.a.zip": "C\xF3digo postal",
      "shop.a.city": "Localidad",
      "qc.petri": "\xA1Petri Heil, {name}! Ens\xE9\xF1aselo a un amigo pescador.",
      "qc.petri0": "\xA1Petri Heil! Ens\xE9\xF1aselo a un amigo pescador.",
      "wl.title": "Mi monedero",
      "wl.pitch": "Invita a amigos pescadores: cada vez que paguen, el 15 % del pago va a tu monedero. Lo usas para pedir material.",
      "wl.yourCode": "Tu c\xF3digo de invitaci\xF3n",
      "wl.invite": "Invitar a un amigo",
      "wl.active": "amigos activos",
      "wl.perMonth": "al mes ahora",
      "wl.pending": "pendiente",
      "wl.toOrder": "Faltan {v} para tu primer pedido (m\xEDnimo CHF 30)",
      "wl.canOrder": "Puedes pedir con tu monedero",
      "wl.codePh": "C\xF3digo de invitaci\xF3n (si tienes)",
      "wl.redeem": "Usar",
      "wl.claimed": "\xA1C\xF3digo a\xF1adido, gracias!",
      "wl.rules": "El saldo solo se a\xF1ade los d\xEDas en que tu amigo paga y se puede usar tras 14 d\xEDas. Un pago reembolsado anula el saldo. El saldo no se paga en efectivo, se usa para material. Solo ganas de las personas que invitaste directamente.",
      "wl.shareText": "{name} te invita a Bisszyt: la mejor hora de picada seg\xFAn el lago, el viento y la temperatura del agua. Mi c\xF3digo: {code}",
      "wl.st.none": "sin empezar",
      "wl.st.trial": "en prueba",
      "wl.st.active": "activo",
      "wl.st.past_due": "pago pendiente",
      "wl.st.canceled": "terminado",
      "wl.e.code": "C\xF3digo no v\xE1lido.",
      "wl.e.already": "Ya tienes un c\xF3digo de invitaci\xF3n.",
      "wl.e.too_late": "Un c\xF3digo solo se puede a\xF1adir en los 7 d\xEDas siguientes al registro.",
      "wl.e.already_paying": "No se puede a\xF1adir un c\xF3digo tras suscribirse.",
      "wl.e.unknown": "No encontramos este c\xF3digo.",
      "wl.e.self": "No puedes usar tu propio c\xF3digo.",
      "pro.tl.today": "Hoy",
      "pro.tl.todayB": "Todo abierto, CHF 0",
      "pro.tl.day5": "D\xEDa 5",
      "pro.tl.day7": "D\xEDa 7",
      "pro.tl.day7B": "Empieza la suscripci\xF3n: {v}; cancela cuando quieras",
      "pro.manage": "Gestionar suscripci\xF3n",
      "pro.fail": "Algo sali\xF3 mal. Int\xE9ntalo de nuevo.",
      "gate.kicker": "\xA1Gr\xFCezi! Hoy en tu sitio:",
      "gate.window": "Mejor hora {w}",
      "gate.noWindow": "Hoy no hay una ventana claramente buena",
      "gate.score": "Nota del d\xEDa {n}/100",
      "shop.title": "Sets de aparejos",
      "shop.intro": "Todo lo que necesita un m\xE9todo en una lista. Los productos se piden para ti en Decathlon Suiza y se env\xEDan a tu direcci\xF3n.",
      "shop.setFor": "Set para {tech}",
      "shop.partsOnly": "Solo accesorios",
      "shop.complete": "Con ca\xF1a + carrete",
      "shop.view": "Ver en Decathlon",
      "shop.add": "A\xF1adir al carrito",
      "shop.added": "A\xF1adido al carrito",
      "shop.cart": "Carrito",
      "shop.clear": "Vaciar",
      "shop.total": "Total",
      "shop.left": "Faltan {v} para pedir (m\xEDnimo CHF 30)",
      "shop.ready": "Listo para pedir",
      "shop.order": "Pedir",
      "shop.soon": "Pedido, monedero y pago se abren con el lanzamiento en App Store / Google Play.",
      "shop.note": "Precios de decathlon.ch a {date}, pueden cambiar; vale el precio en el momento del pedido. Las im\xE1genes son dibujos del tipo de art\xEDculo, no fotos.",
      "shop.patent": "Los se\xF1uelos artificiales requieren licencia en muchos lagos; consulta las normas del lago.",
      "shop.openSet": "Set para este m\xE9todo: {v}",
      "shop.myRods": "Mis ca\xF1as",
      "gk.rod": "Ca\xF1a: lanza el cebo y transmite la picada",
      "gk.reel": "Carrete: guarda el hilo y recoge el pez",
      "gk.braid": "Trenzado: sin elasticidad, la picada llega directa",
      "gk.fluoro": "Bajo de fluorocarbono: casi invisible en el agua",
      "gk.dsweight": "Plomo drop shot: mantiene el montaje en el fondo",
      "gk.hook": "Anzuelos: para drop shot y wacky",
      "gk.softbait": "Vinilo: imita un pez peque\xF1o",
      "gk.jighead": "Cabeza plomada: peso y anzuelo en uno",
      "gk.leader": "Bajo de acero: imprescindible contra los dientes del lucio",
      "gk.shadset": "Vinilos ya montados",
      "set.privacy": "Privacidad",
      "cm.joinHint": "Un toque para entrar y compartir tu captura",
      "cm.post": "Compartir captura",
      "cm.latest": "\xDAltimas capturas de la comunidad",
      "cm.ctaLive": "Comparte la foto de tu captura y, si quieres, el sitio, para que otros pescadores la vean.",
      "cm.delete": "Borrar",
      "cm.report": "Denunciar",
      "cm.reported": "Denunciado, gracias.",
      "cm.posted": "\xA1Compartido!",
      "cm.signinT": "Entrar",
      "cm.signinB": "Inicia sesi\xF3n para compartir tu captura. Solo guardamos tu nombre y correo; n\xFAmero y sitio son opcionales.",
      "cm.signinFail": "No se pudo entrar. Int\xE9ntalo de nuevo.",
      "cm.signinPrivacy": "Puedes borrar tu cuenta y todas tus publicaciones cuando quieras en Ajustes > Perfil.",
      "cm.needPhoto": "Elige una foto.",
      "cm.postFail": "No se pudo compartir. Revisa la conexi\xF3n e int\xE9ntalo de nuevo.",
      "cm.pickPhoto": "Elegir foto",
      "cm.species": "Pez",
      "cm.date": "Fecha",
      "cm.place": "Sitio",
      "cm.placeNote": "No se guarda la ubicaci\xF3n exacta, solo el nombre del sitio que escribes. Los datos de ubicaci\xF3n de la foto se eliminan antes de enviarla.",
      "cm.sending": "Enviando\u2026",
      "cm.publish": "Compartir",
      "pf.account": "Sesi\xF3n: {email}",
      "pf.signout": "Salir",
      "pf.delAccount": "Borrar cuenta",
      "pf.delConfirm": "\xBFSeguro? Toca otra vez: se borrar\xE1n la cuenta y todas las publicaciones",
      "pf.syncFail": "No se pudo guardar el perfil en tu cuenta.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, un paso por delante en cada salida",
      "pro.sub": "Prueba {n} d\xEDas gratis y luego sigue con el plan anual o mensual.",
      "pro.yearly": "Anual",
      "pro.monthly": "Mensual",
      "pro.year": "a\xF1o",
      "pro.month": "mes",
      "pro.perMonth": "solo {v} al mes",
      "pro.vsMonthly": "{v} al a\xF1o con el plan mensual",
      "pro.flex": "Cancela cualquier mes",
      "pro.value": "{m} al mes: menos que una caja de vinilos en Decathlon ({p}). A cambio, cada d\xEDa durante un a\xF1o el momento y el montaje adecuados.",
      "pro.f.ch": "Toda Suiza: normas oficiales de 36 lagos, vedas y tallas m\xEDnimas",
      "pro.f.days": "Previsi\xF3n a 10 d\xEDas: viento, rachas, lluvia y presi\xF3n hora a hora",
      "pro.f.water": "Temperatura del agua y mapa de profundidad de 22 lagos",
      "pro.f.best": "Cada d\xEDa las mejores horas de picada y an\xE1lisis del pez objetivo",
      "pro.f.tackle": "Aparejo seg\xFAn las condiciones: 15 m\xE9todos, peso, color, recogida",
      "pro.f.map": "Tu sitio en el mapa, puntos de orilla y ruta",
      "pro.f.log": "Diario de capturas y una previsi\xF3n que aprende de tus capturas",
      "pro.f.community": "Comunidad: capturas y sitios de otros pescadores",
      "pro.f.noads": "Uso ilimitado, sin anuncios",
      "pro.cta": "Empezar {n} d\xEDas gratis",
      "pro.soon": "La suscripci\xF3n empieza con el lanzamiento en App Store y Google Play. Hasta entonces todo est\xE1 abierto gratis.",
      "pf.createT": "Crea tu perfil",
      "pf.createB": "Basta con tu nombre: la app te habla por tu nombre. Foto, n\xFAmero y sitio favorito solo si quieres.",
      "pf.create": "Crear",
      "pf.edit": "Editar",
      "pf.phonePublic": "visible para otros pescadores",
      "pf.phoneHidden": "oculto",
      "pf.needName": "Escribe tu nombre.",
      "pf.badEmail": "El correo electr\xF3nico no parece v\xE1lido.",
      "pf.badPhone": "El n\xFAmero de tel\xE9fono no parece v\xE1lido.",
      "pf.badPhoto": "No se pudo leer la foto.",
      "pf.photo": "Foto",
      "pf.photoRemove": "Quitar",
      "pf.name": "Nombre",
      "pf.email": "Correo",
      "pf.phone": "Tel\xE9fono",
      "pf.optional": "opcional",
      "pf.showPhone": "Mostrar mi n\xFAmero a otros pescadores (para pescar juntos)",
      "pf.spot": "Sitio favorito",
      "pf.useSpot": "Sitio actual",
      "pf.local": "Por ahora tu perfil solo se guarda en este dispositivo. Cuando lleguen las cuentas podr\xE1s pasarlo a tu cuenta.",
      "pf.save": "Guardar",
      "pf.cancel": "Cancelar",
      "pf.delete": "Borrar perfil",
      "pf.askT": "\xBFNos conocemos?",
      "pf.askB": "Llevas unos d\xEDas usando Bisszyt. Con tu nombre la app te habla de forma personal. Son 10 segundos, el resto es opcional.",
      "pf.later": "Ahora no",
      "gr.m": "Buenos d\xEDas, {name}",
      "gr.d": "Buenas tardes, {name}",
      "gr.e": "Buenas tardes, {name}",
      "gr.n": "Buenas noches, {name}",
      "share.cta": "Enviar a un amigo pescador",
      "share.text": "Con esta app veo la mejor hora de picada seg\xFAn el lago, el viento y la temperatura del agua. \xC9chale un vistazo:",
      "share.textName": "{name} te recomienda Bisszyt: la mejor hora de picada seg\xFAn el lago, el viento y la temperatura del agua, y el aparejo correcto.",
      "share.copied": "Enlace copiado",
      "cm.tab": "Comunidad",
      "cm.dev": "Desarrollador de la app",
      "cm.spot": "Sitio favorito",
      "cm.posts": "Publicaciones: {n}",
      "cm.verified": "Cuenta verificada",
      "cm.ctaT": "Muestra aqu\xED tambi\xE9n tu captura",
      "cm.ctaB": "Pronto cada uno podr\xE1 abrir su perfil: compartir su captura con foto, mostrar si quiere su sitio favorito y pescar junto a otros pescadores. Anota ya tus capturas.",
      "cm.ctaBtn": "Anotar mi captura",
      "tk.noneGood": "Ning\xFAn m\xE9todo encaja de verdad a esta hora y en este punto; abajo la opci\xF3n menos mala.",
      "tk.weak": "Flojo ahora ({n})",
      "tk.fit": "Encaje {n}",
      "tk.freeArtificial": "Sin licencia (pesca libre), muchos lagos solo permiten cebo natural (p. ej. Bodensee, Walensee, Z\xFCrichsee). Se\xF1uelos como jig, drop shot o cucharilla suelen requerir licencia; consulta las normas del lago.",
      "tk.freeNatural": "Cebo natural: el tipo que la pesca libre sin licencia permite en muchos lagos (p. ej. Bodensee, Walensee, Z\xFCrichsee); los detalles cambian seg\xFAn el lago.",
      "tk.lakeGear": "{lake}: normas oficiales de aparejos",
      "adv.c.worm": "Lombriz fresca o asticot",
      "adv.c.deadbait": "Peces peque\xF1os del mismo lago (consulta las normas)",
      "adv.s.still": "D\xE9jalo quieto, mu\xE9velo muy suave de vez en cuando"
    };
  }
});

// ../src/i18n/sh.ts
var sh;
var init_sh = __esm({
  "../src/i18n/sh.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    sh = {
      "app.updated": "A\u017Eurirano {age}",
      "app.loading": "U\u010Ditavanje\u2026",
      "app.auto": "automatski svakih 10 min",
      "app.newVersion": "Dostupna je nova verzija.",
      "app.update": "A\u017Euriraj",
      "app.refresh": "Osvje\u017Ei",
      "tab.panel": "Pregled",
      "tab.forecast": "Prognoza",
      "tab.fish": "Ribe",
      "tab.map": "Karta",
      "tab.more": "Dnevnik",
      "spot.select": "Odaberi mjesto",
      "spot.fromMap": "Odaberi na karti",
      "spot.main": "Halbinsel Au \xB7 Mol",
      "err.section": "Ovaj dio se nije mogao u\u010Ditati",
      "err.retry": "Poku\u0161aj ponovo",
      "time.now": "upravo",
      "time.min": "prije {n} min",
      "time.hour": "prije {n} h",
      "time.day": "prije {n} dana",
      "day.today": "Danas",
      "day.tomorrow": "Sutra",
      "slot.sabah": "Jutro",
      "slot.ogle": "Podne",
      "slot.os": "Poslijepodne",
      "slot.aksam": "Ve\u010Der",
      "slot.past": "Pro\u0161lo",
      "kind.MEASURED": "Izmjereno",
      "kind.FORECAST": "Prognoza",
      "kind.MODELLED": "Model",
      "kind.DERIVED": "Izra\u010Dunato",
      "kind.HEURISTIC": "Iskustveno pravilo",
      "kind.HISTORICAL": "Povijest",
      "kind.UNAVAILABLE": "Nema podataka",
      "src.live": "a\u017Eurno",
      "src.cached": "iz memorije",
      "src.error": "gre\u0161ka",
      "src.loading": "u\u010Ditava se",
      "lvl.iyi": "Dobro",
      "lvl.orta": "Srednje",
      "lvl.kotu": "Lo\u0161e",
      "lvl.yok": "Nema podataka",
      "score.veryGood": "Vrlo dobro",
      "score.good": "Dobro",
      "score.ok": "Srednje",
      "score.weak": "Slabo",
      "score.blocked": "Nije pogodno",
      "dayT.veryGood": "Vrlo dobar dan",
      "dayT.good": "Dobar dan",
      "dayT.ok": "Prosje\u010Dan dan",
      "dayT.weak": "Slab dan",
      "r.wind.calm": "Tiho",
      "r.wind.light": "Slab",
      "r.wind.moderate": "Umjeren",
      "r.wind.fresh": "Svje\u017E",
      "r.wind.strong": "Vrlo jak",
      "r.gust.ok": "Mirno",
      "r.gust.care": "Oprez",
      "r.gust.hard": "Jaki",
      "r.gust.danger": "Opasni",
      "r.rain.dry": "Suho",
      "r.rain.light": "Vrlo slaba",
      "r.rain.rain": "Ki\u0161ovito",
      "r.rain.heavy": "Jaka ki\u0161a",
      "r.press.falling": "Pada",
      "r.press.steady": "Stabilan",
      "r.press.rising": "Brzo raste",
      "r.side.on": "s jezera prema obali",
      "r.side.off": "s kopna prema jezeru",
      "r.side.cross": "uz obalu",
      "r.noData": "Nema podataka",
      "dir.variable": "Bez smjera (vrlo slab)",
      "dir.0": "Sa sjevera",
      "dir.1": "Sa sjever-sjeveroistoka",
      "dir.2": "Sa sjeveroistoka",
      "dir.3": "S istok-sjeveroistoka",
      "dir.4": "S istoka",
      "dir.5": "S istok-jugoistoka",
      "dir.6": "S jugoistoka",
      "dir.7": "S jug-jugoistoka",
      "dir.8": "S juga",
      "dir.9": "S jug-jugozapada",
      "dir.10": "S jugozapada",
      "dir.11": "Sa zapad-jugozapada",
      "dir.12": "Sa zapada",
      "dir.13": "Sa zapad-sjeverozapada",
      "dir.14": "Sa sjeverozapada",
      "dir.15": "Sa sjever-sjeverozapada",
      "face.0": "sjever",
      "face.1": "sjever-sjeveroistok",
      "face.2": "sjeveroistok",
      "face.3": "istok-sjeveroistok",
      "face.4": "istok",
      "face.5": "istok-jugoistok",
      "face.6": "jugoistok",
      "face.7": "jug-jugoistok",
      "face.8": "jug",
      "face.9": "jug-jugozapad",
      "face.10": "jugozapad",
      "face.11": "zapad-jugozapad",
      "face.12": "zapad",
      "face.13": "zapad-sjeverozapad",
      "face.14": "sjeverozapad",
      "face.15": "sjever-sjeverozapad",
      "wx.clear": "Vedro",
      "wx.partly": "Djelomi\u010Dno obla\u010Dno",
      "wx.cloud": "Obla\u010Dno",
      "wx.fog": "Magla",
      "wx.drizzle": "Rosulja",
      "wx.rain": "Ki\u0161a",
      "wx.snow": "Snijeg",
      "wx.showers": "Pljuskovi",
      "wx.snowShowers": "Snje\u017Eni pljuskovi",
      "wx.storm": "Grmljavina",
      "wx.variable": "Promjenjivo",
      "wx.unknown": "Nepoznato",
      "q.wind": "Vjetar",
      "q.gust": "Udari",
      "q.rain": "Ki\u0161a",
      "q.pressure": "Tlak",
      "q.air": "Zrak",
      "q.water": "Voda",
      "q.waterModel": "Voda (model)",
      "q.feels": "osje\u0107aj {v}\xB0",
      "q.cloud": "oblaci {v}%",
      "q.time": "Vrijeme",
      "u.kmh": "km/h",
      "d.bestHour": "Najbolje vrijeme {time} \xB7 {species}",
      "d.legend.good": "Dobro",
      "d.legend.ok": "Srednje",
      "d.legend.weak": "Slabo",
      "d.legend.none": "Nije pogodno / no\u0107",
      "d.wxStrip": "Vrijeme po satima",
      "d.week": "10 dana",
      "d.farNote": "Daleki dan: samo ECMWF model, mo\u017Ee se promijeniti kako se datum pribli\u017Eava. Podaci se osvje\u017Eavaju svakih 10 minuta.",
      "d.farTag": "1 model",
      "d.hourly": "Dijelovi dana",
      "d.bestTag": "Najbolji dan",
      "d.statWind": "Vjetar, km/h",
      "d.statGust": "Udari, km/h",
      "d.bySpecies": "Po vrsti",
      "d.nowMeasured": "Izmjereno {time} ({age}) \xB7 stanica {station}, {km} km",
      "d.depth": "Dubina od mola prema jezeru",
      "d.sources": "Izvori podataka i a\u017Eurnost",
      "d.danger": "{what} se o\u010Dekuje oko {time}.",
      "d.dangerStorm": "Grmljavina",
      "d.dangerGust": "Opasni udari ({v} km/h)",
      "d.best.great": "Najbolje {ranges}",
      "d.best.good": "Dobro: {ranges}",
      "d.best.none": "Nema jasno dobrog termina",
      "d.flag.storm": "opasnost od grmljavine",
      "d.flag.gusty": "jaki udari",
      "d.flag.rainy": "ki\u0161ovito",
      "d.and": " i ",
      "slot.bestAt": "Najbolje: {species}, {time}",
      "slot.rain": "{p}% \xB7 {mm} mm",
      "slot.rainDry": "{p}%",
      "p.jetty": "Mol",
      "p.lake": "jezero",
      "p.light": "Lagani \u0161tap (~30 m zaba\u010Daja): dno oko {d} m",
      "p.heavy": "Te\u0161ki jig (~50 m zaba\u010Daja): dno oko {d} m",
      "p.shallow": "Prvih {m} m pli\u0107aka nije izmjereno (manje od 5 m).",
      "p.loading": "U\u010Ditavanje dubina\u2026",
      "p.none": "Nema profila dubine za ovo mjesto.",
      "h.close": "Zatvori",
      "h.why": "{label} \u2014 za\u0161to?",
      "h.model": "Model: {m} \xB7 Ocjena je iskustveno pravilo, nije jamstvo ulova.",
      "h.windIs": "Vjetar pu\u0161e {side}.",
      "h.lastModel": "(posljednja vrijednost modela)",
      "f.numbers": "Vrijednosti po satu",
      "f.hideNumbers": "Sakrij vrijednosti",
      "f.colorNote": "Boja: zeleno dobro, \u017Euto srednje, crveno lo\u0161e. Vjetar i udari u km/h, ki\u0161a u mm/h. Dodirni red \u2192 detalji tog sata.",
      "f.models": "Koji se model koristi?",
      "f.hideModels": "Sakrij podatke o modelu",
      "f.hours": "{n} sati",
      "f.noData": "nema podataka",
      "f.modelsNote": "Za svaki sat koristi se najprecizniji dostupni model: {list}.",
      "fi.goodHours": "Dobri sati: {ranges}",
      "fi.noGood": "Nema jasno dobrih sati za ovu vrstu.",
      "fi.peak": "vrhunac {time}",
      "fi.note": "Dodirni obojenu traku \u2192 obja\u0161njenje za taj sat. Ocjena je iskustveno pravilo. Ima\u0161 {n} zapisa.",
      "fi.learnOn": "Ocjena sada uzima u obzir i tvoje ulove.",
      "fi.learnOff": "Nakon 20 zapisa ocjena po\u010Dinje u\u010Diti iz tvojih ulova.",
      "fi.mine": "Iz tvog dnevnika",
      "fi.insight": "{species}: ve\u0107ina tvojih ulova pri vjetru od {wind} km/h i u {slot} ({n} zapisa).",
      "fi.techniques": "Tehnike za {species}",
      "hb.early": "rano jutro",
      "hb.morning": "jutro",
      "hb.noon": "sredina dana",
      "hb.afternoon": "poslijepodne",
      "hb.evening": "ve\u010Der",
      "fx.safety": "Sigurnost",
      "fx.gust": "Udari",
      "fx.hours": "Dozvoljeno vrijeme",
      "fx.season": "Sezona",
      "fx.wind": "Vjetar",
      "fx.onshore": "Vjetar prema obali",
      "fx.offshore": "Vjetar s kopna",
      "fx.cross": "Bo\u010Dni vjetar",
      "fx.side": "Smjer obale",
      "fx.waves": "Valovi",
      "fx.light": "Svjetlo",
      "fx.pressure": "Tlak",
      "fx.water": "Temperatura vode",
      "fx.wtrend": "Trend vode",
      "fx.cloud": "Obla\u010Dnost",
      "fx.rain": "Ki\u0161a",
      "fx.depth": "Dubina",
      "fx.personal": "Tvoji zapisi",
      "fx.closed": "Lovostaj",
      "fd.closed": "Ova vrsta je sada u lovostaju na ovom jezeru \u2014 svaki ulov odmah pusti.",
      "fd.protected": "Ova vrsta je za\u0161ti\u0107ena cijele godine na ovom jezeru.",
      "fd.storm": "O\u010Dekuje se grmljavina \u2014 karbonski \u0161tap privla\u010Di munje, napusti obalu.",
      "fd.gustDanger": "Udari {v} km/h \u2014 opasno.",
      "fd.gustCare": "Udari {v} km/h \u2014 zabacivanje i kontrola su te\u0161ki.",
      "fd.hours": "Izvan dozvoljenog vremena ribolova na ovom jezeru.",
      "fd.spawn": "Mogu\u0107e vrijeme mrijesta \u2014 pa\u017Eljivo s ribom, razmisli o pu\u0161tanju.",
      "fd.season.top": "Vrlo dobra sezona (jesenje hranjenje).",
      "fd.season.good": "Dobra sezona.",
      "fd.season.weak": "Slaba sezona \u2014 riba je duboko i troma.",
      "fd.season.mid": "Prosje\u010Dna sezona.",
      "fd.wind.none": "Nema podataka o vjetru.",
      "fd.wind.calm": "Tiho ({v} km/h) \u2014 lako zabacivanje, jasan kontakt s dnom.",
      "fd.wind.light": "Slab vjetar ({v} km/h) \u2014 dobro.",
      "fd.wind.fresh": "Svje\u017E vjetar ({v} km/h) \u2014 kontakt s dnom s laganim mamcima postaje te\u017Ei.",
      "fd.wind.strong": "Vrlo jak vjetar ({v} km/h) \u2014 te\u0161ko za kontrolu.",
      "fd.onshore": "Vjetar pu\u0161e s jezera prema obali: sitna riba se gura prema obali.",
      "fd.onshoreStrong": "Jak vjetar prema obali: valovi i prskanje, oprez.",
      "fd.offshore": "Vjetar pu\u0161e s kopna prema jezeru: voda uz obalu ostaje mirna.",
      "fd.cross": "Bo\u010Dni vjetar: blago zano\u0161enje, lako za kontrolu.",
      "fd.side.unknown": "Smjer obale nepoznat ili je vjetar vrlo slab.",
      "fd.waves": "Procijenjeni valovi ~{cm} cm ({km} km otvorene vode u smjeru vjetra) \u2014 lagane mamce je te\u0161ko kontrolirati.",
      "fd.light.twilight": "Zora ili sumrak \u2014 najaktivnije vrijeme.",
      "fd.light.nightZander": "Mrak \u2014 smu\u0111 sada lovi.",
      "fd.light.night": "Mrak \u2014 ova vrsta lovi vidom, aktivnost je niska.",
      "fd.light.bright": "Jako podnevno sunce \u2014 smu\u0111 se povla\u010Di u dubinu.",
      "fd.light.soft": "Obla\u010Dan dan \u2014 meko svjetlo.",
      "fd.press.falling": "Tlak pada ({v} hPa / 3 h) \u2014 hranjenje prije fronte.",
      "fd.press.rising": "Tlak brzo raste (+{v} hPa / 3 h) \u2014 zati\u0161je nakon fronte.",
      "fd.press.post": "+{v} hPa u 24 h \u2014 nakon fronte.",
      "fd.press.steady": "Stabilan tlak.",
      "fd.water.ok": "{v} \xB0C (model) \u2014 pogodno.",
      "fd.water.out": "{v} \xB0C (model) \u2014 izvan omiljenog raspona {lo}\u2013{hi} \xB0C.",
      "fd.water.none": "Temperatura vode nije dostupna.",
      "fd.wtrend.cool": "Voda se hladi ({v} \xB0C/dan).",
      "fd.wtrend.warm": "Voda se zagrijava (+{v} \xB0C/dan).",
      "fd.cloud": "Obla\u010Dno nebo ({v}%).",
      "fd.rain.mod": "Uporna ki\u0161a {v} mm/h \u2014 te\u017Ea kontrola mamca i boravak na obali.",
      "fd.rain.shower": "Pljuskovi: nestabilan zrak, mogu\u0107i iznenadni udari.",
      "fd.rain.risk": "Vjerojatnost ki\u0161e {v}\xA0%.",
      "fd.rain.heavy": "Jaka ki\u0161a {v} mm/h \u2014 lo\u0161e za ribolov s obale.",
      "fd.rain.light": "Slaba ki\u0161a {v} mm/h \u2014 malo utje\u010De na grizenje.",
      "fd.depth.none": "Nema izmjerene vode dublje od 5 m na dometu zaba\u010Daja.",
      "fd.depth.pike": "~{v} m na dometu zaba\u010Daja \u2014 i \u0161tuka koristi rub.",
      "fd.depth.drop": "~{v} m na dometu zaba\u010Daja \u2014 prednost strmog ruba.",
      "fd.personal.pos": "\u010Cesto si lovio u sli\u010Dnim uvjetima.",
      "fd.personal.neg": "Ima\u0161 malo zapisa u ovim uvjetima.",
      "m.layerMap": "Karta",
      "m.layerAir": "Zra\u010Dni snimak",
      "m.layerDepth": "Dubina (boja + izobate 10 m)",
      "m.layerHill": "Reljef dna",
      "m.picked": "Odabrana to\u010Dka",
      "m.checking": "provjera kantona\u2026",
      "m.namePh": "Naziv mjesta (npr. kraj mola)",
      "m.save": "Spremi kao mjesto",
      "m.added": "Dodano i odabrano.",
      "m.spotN": "Mjesto {n}",
      "m.saved": "Spremljena mjesta",
      "m.delete": "Obri\u0161i",
      "m.about": "O podacima o dubini",
      "m.locating": "Tra\u017Eenje lokacije\u2026",
      "m.noGeo": "Lokacija nije podr\u017Eana.",
      "m.geoAcc": "To\u010Dnost \xB1{m} m (lokacija ostaje na ure\u0111aju).",
      "m.geoErr": "Lokacija nije dostupna: {e}",
      "m.main": "Mol Au",
      "qc.button": "Ulov",
      "qc.saved": "{species} spremljeno \u2014 dodaj fotografiju i du\u017Einu kasnije u Dnevnik \u203A Povijest.",
      "qc.failed": "Spremanje nije uspjelo: {e}",
      "sp.Egli": "Grge\u010D",
      "sp.Zander": "Smu\u0111",
      "sp.Hecht": "\u0160tuka",
      "sp.Forelle": "Pastrva",
      "sp.Felchen": "Ozimica (Felchen)",
      "sp.Seesaibling": "Jezerska zlatov\u010Dica",
      "sp.\xC4sche": "Lipljen",
      "sp.Di\u011Fer": "Ostalo",
      "mo.journal": "Ulovi",
      "mo.notify": "Obavijesti",
      "mo.guide": "Vrijednosti",
      "mo.rules": "Pravila",
      "mo.tackle": "Oprema",
      "mo.reliability": "Pouzdanost",
      "mo.sources": "Izvori",
      "j.new": "Novo",
      "j.history": "Povijest",
      "j.stats": "Statistika",
      "j.count": "Broj",
      "j.length": "Du\u017Eina (cm)",
      "j.weight": "Te\u017Eina (g)",
      "j.technique": "Tehnika (drop shot, jig\u2026)",
      "j.bait": "Mamac / boja / te\u017Eina",
      "j.note": "Bilje\u0161ka",
      "j.when": "Vrijeme (prazno = sada)",
      "j.photo": "Dodaj fotografiju",
      "j.save": "Spremi",
      "j.autoNote": "Vrijeme, vjetar, tlak i temperatura vode tog sata dodaju se automatski. Sve ostaje samo na ovom ure\u0111aju.",
      "j.all": "Sve",
      "j.total": "riba ukupno",
      "j.days": "dana",
      "j.bySpecies": "Po vrsti",
      "j.byMonth": "Po mjesecu",
      "j.biggest": "Najve\u0107a riba",
      "j.biggestLen": "najve\u0107a {cm} cm",
      "j.export": "Izvoz (JSON)",
      "j.fish": "{n} riba",
      "j.delete": "Obri\u0161i",
      "j.confirm": "Da, obri\u0161i",
      "j.cancel": "Odustani",
      "j.saveFail": "Spremanje nije uspjelo: {e}",
      "n.title": "Obavijesti",
      "n.homescreen": "Za obavijesti na iPhoneu: Safari \u2192 Podijeli \u2192 Dodaj na po\u010Detni zaslon, zatim otvori aplikaciju s po\u010Detnog zaslona.",
      "n.unsupported": "Ovaj ure\u0111aj ne podr\u017Eava Web Push (potreban je iOS 16.4 ili noviji).",
      "n.storm": "Upozorenje na grmljavinu i opasne udare (12 sati unaprijed)",
      "n.daily": "Svake ve\u010Deri u 19:00 \u2014 sutra\u0161nje najbolje vrijeme",
      "n.enable": "Uklju\u010Di obavijesti",
      "n.test": "Po\u0161alji probu",
      "n.disable": "Isklju\u010Di",
      "n.on": "Uklju\u010Deno \u2713",
      "n.off": "Isklju\u010Deno.",
      "n.testOk": "Probna obavijest poslana \u2713",
      "n.testFail": "Proba nije uspjela.",
      "n.note": "Upozorenja se ra\u010Dunaju za glavno mjesto Au. Upozorenje na oluju je pravilo aplikacije, nije slu\u017Ebeno upozorenje.",
      "n.denied": "Dozvola za obavijesti nije dana (Postavke iPhonea \u2192 Obavijesti \u2192 Bisszyt).",
      "n.noDevice": "Ovaj ure\u0111aj ili preglednik ne podr\u017Eava obavijesti.",
      "n.server": "Registracija na poslu\u017Eitelju nije uspjela (HTTP {s}).",
      "g.title": "\u0160to zna\u010De vrijednosti?",
      "g.wind": "Vjetar 0\u201315 km/h je dobar (uklju\u010Duju\u0107i ti\u0161inu): lako zabacivanje, jasan kontakt s dnom. 15\u201322 srednje, iznad 22 lo\u0161e.",
      "g.gust": "Udari ispod 30 mirni, 30\u201340 oprez, iznad 40 lo\u0161e, iznad 55 opasno.",
      "g.dir": "Smjer = odakle vjetar dolazi; strelica pokazuje kamo pu\u0161e. Vjetar prema obali gura sitnu ribu prema molu.",
      "g.rain": "Ki\u0161a: ispod 0,5 mm na sat ra\u010Duna se kao suho, iznad 2 mm je jaka.",
      "g.press": "Tlak: stabilan ili polako pada je dobro; rast ve\u0107i od 2 hPa u 3 sata (nakon fronte) je lo\u0161e.",
      "g.ownRules": "Ove granice su iskustvena pravila aplikacije, nisu slu\u017Ebene vrijednosti.",
      "g.water": "Temperatura vode (omiljena po vrsti)",
      "g.colors": "Boje ocjene",
      "g.colorsText": "70 i vi\u0161e dobro (80+ vrlo dobro) \xB7 55\u201369 srednje \xB7 ispod 55 slabo \xB7 sivo: no\u0107, izvan dozvoljenog vremena ili grmljavina",
      "g.pressRow": "stabilan / pada",
      "g.pressBad": "brzo raste",
      "push.stormTitle": "Au: upozorenje na oluju",
      "push.storm": "{what}, oko {hour}:00.",
      "push.thunder": "Grmljavina",
      "push.gust": "Opasni udari {v} km/h",
      "push.dailyTitle": "Sutra u Au",
      "push.daily": "Sutra najbolje: oko {hour}:00, {species} \u2014 {label} ({score}).",
      "push.test": "Obavijesti rade \u2713",
      "bite.tackleFor": "Oprema: {species}",
      "bite.title": "\u0160to ovdje grize?",
      "bite.at": "za {time}",
      "bite.rodYours": "Tvoj \u0161tap: {rod}",
      "bite.rodGeneric": "Preporu\u010Deni \u0161tap: baca\u010Dka te\u017Eina {range} g",
      "bite.why": "Za\u0161to ova monta\u017Ea?",
      "bite.others": "Ostale vrste",
      "leg.open": "Dozvoljeno",
      "leg.closed": "Lovostaj ({from}\u2013{to})",
      "leg.protected": "Za\u0161ti\u0107eno cijele godine",
      "leg.min": "min. {cm} cm",
      "leg.limit": "{n} dnevno",
      "leg.noLimit": "bez dnevnog ograni\u010Denja",
      "adv.weight": "{lo}\u2013{hi} g",
      "adv.c.natural": "Prirodne boje (zelena, sme\u0111a, srebrna)",
      "adv.c.bright": "Jarke boje (chartreuse, naran\u010Dasta, bijela)",
      "adv.c.dark": "Tamne ili UV boje (crna, ljubi\u010Dasta, UV)",
      "adv.s.slow": "Vrlo sporo vo\u0111enje, duge pauze",
      "adv.s.normal": "Normalan tempo, kratke pauze",
      "adv.s.fast": "Br\u017Ee i \u017Eivahnije vo\u0111enje",
      "adv.l.steel": "\u010Celi\u010Dni ili titanski predvez (najmanje 7 kg) obavezan",
      "adv.l.fluoroZ": "Fluorokarbonski predvez 0,28\u20130,30 mm",
      "adv.l.fluoroE": "Fluorokarbonski predvez 0,20\u20130,25 mm",
      "adv.r.deep": "~{d} m dubine na dometu zaba\u010Daja: te\u017Ee, da do\u0111e do dna.",
      "adv.r.wind": "Vjetar {w} km/h: te\u017Ee, protiv zano\u0161enja strune.",
      "adv.r.calm": "Tiho: lak\u0161e, prirodnija prezentacija.",
      "adv.r.dark": "Mrak: tamna silueta se bolje vidi.",
      "adv.r.lowlight": "Malo svjetla ili mutna voda: jarke boje se isti\u010Du.",
      "adv.r.clear": "Svijetlo i bistro: prirodne boje manje pla\u0161e ribu.",
      "q.leader": "Predvez",
      "q.colour": "Boja",
      "q.speed": "Vo\u0111enje",
      "q.weight": "Te\u017Eina",
      "sg.title": "Ribe u jezeru",
      "sg.lake": "Jezero",
      "sg.where": "Gdje?",
      "sg.how": "Kako loviti",
      "sg.bait": "Mamci i monta\u017Ea",
      "sg.best": "Najbolje vrijeme",
      "sg.rules": "Pravilo Ciri\u0161kog jezera",
      "sg.catch": "Ulov ribi\u010Da 2024: Cirisko jezero {z} kg, Obersee {o} kg",
      "sg.catchSrc": "Izvor: Konkordat Z\xFCrichsee\u2013Linthkanal\u2013Walensee, godi\u0161nje izvje\u0161\u0107e 2024.",
      "sg.general": "Savjeti se temelje na op\u0107em ribolovnom iskustvu (iskustvena pravila), bez jamstva.",
      "sg.photo": "Fotografija: {author}, {licence}, Wikimedia Commons",
      "sg.open": "Detalji",
      "sg.egli.where": "Kamenite obale, stupovi molova i rubovi trave uz obalu; zimi dublje (10\u201330 m).",
      "sg.egli.how": "Mali jig, drop shot ili mala blinkerica blizu dna s kratkim skokovima.",
      "sg.egli.bait": "Shad ili crv 5\u20137 cm; 5\u201314 g; fluorokarbonski predvez 0,20\u20130,25 mm.",
      "sg.egli.best": "Jesen (rujan\u2013studeni / septembar\u2013novembar), zora i sumrak.",
      "sg.zander.where": "Duboki rubovi i strukture na dnu, danju 10\u201325 m; u sumrak i no\u0107u pli\u0107e.",
      "sg.zander.how": "Te\u0161ki jig, stepenasto vo\u0111enje po dnu; grizovi obi\u010Dno dolaze u padu.",
      "sg.zander.bait": "Shad 10\u201312 cm, glava 14\u201328 g; fluorokarbonski predvez 0,28\u20130,30 mm.",
      "sg.zander.best": "Jesen; zora, sumrak i obla\u010Dni, vjetroviti dani.",
      "sg.hecht.where": "Rubovi trave i trske, molovi, prijelazi iz pli\u0107aka u dubinu.",
      "sg.hecht.how": "Leptiri, blinkerice, jerkbaiti ili veliki shadovi s promjenjivom brzinom.",
      "sg.hecht.bait": "Mamci 10\u201320 cm, 15\u201340 g; \u010Deli\u010Dni ili titanski predvez obavezan.",
      "sg.hecht.best": "Jesen i po\u010Detak zime; cijeli dan, osobito kad je obla\u010Dno.",
      "sg.forelle.where": "Otvorena voda uz jata sitne ribe, u hladnim dubokim slojevima; u prolje\u0107e blizu povr\u0161ine.",
      "sg.forelle.how": "Dugi zaba\u010Daji s obale blinkericama ili voblerima; uglavnom se lovi panulom s \u010Damca.",
      "sg.forelle.bait": "Blinkerice 10\u201325 g, vitki vobleri; fluorokarbonski predvez 0,25\u20130,30 mm.",
      "sg.forelle.best": "Prolje\u0107e (izvan lovostaja); hladni, obla\u010Dni dani.",
      "sg.felchen.where": "Otvorena voda, 5\u201340 m ovisno o sezoni; ponekad na povr\u0161ini lovi kukce.",
      "sg.felchen.how": "Uglavnom vertikalni ribolov s \u010Damca \u201EHegene\u201D sistemom nimfi; te\u0161ko s obale.",
      "sg.felchen.bait": "Male nimfe, tanka struna 0,12\u20130,16 mm, osjetljiv vrh.",
      "sg.felchen.best": "Prolje\u0107e i ljeto; mirni dani bez vjetra.",
      "sg.seesaibling.where": "Hladna, duboka voda, obi\u010Dno ispod 20 m.",
      "sg.seesaibling.how": "Duboki vertikalni ribolov ili panula; rijetko s obale.",
      "sg.seesaibling.bait": "Mala blinkerica, pilker ili nimfa; fina oprema.",
      "sg.seesaibling.best": "Kraj zime i prolje\u0107e (izvan lovostaja).",
      "sg.aesche.where": "Teku\u0107e, \u010Diste i hladne vode; u jezeru rijedak.",
      "sg.aesche.how": "Za\u0161ti\u0107en cijele godine u Ciri\u0161kom jezeru \u2014 odmah i pa\u017Eljivo pusti.",
      "sg.aesche.bait": "\u2014",
      "sg.aesche.best": "\u2014",
      "fav.add": "Dodaj u omiljene",
      "fav.remove": "Ukloni iz omiljenih",
      "fav.title": "Omiljeno",
      "fav.here": "Ovdje si",
      "m.nearYou": "Najbli\u017Ee spremljeno mjesto: {name} ({d} m)",
      "m.follow": "Prati moju lokaciju",
      "tab.guide": "Vodi\u010D za ribe",
      "fi.tabHours": "Dan po dan",
      "leg.unknown": "Za ovo jezero nije navedeno pravilo",
      "leg.lakeNone": "Ovo mjesto nije na podr\u017Eanom jezeru.",
      "leg.noteLake": "Pravila za {lake} ({stand}). Druga jezera imaju druga pravila.",
      "leg.limitNA": "dnevno ograni\u010Denje nije navedeno u dokumentu",
      "sp.Tr\xFCsche": "Mani\u0107",
      "sp.Rotauge": "Bodorka",
      "sp.Rotfeder": "Crvenperka",
      "sp.Brachsmen": "Deverika",
      "sp.Schleie": "Linjak",
      "sp.Karpfen": "\u0160aran",
      "sp.Alet": "Klen",
      "sp.Hasel": "Kleni\u0107 (Hasel)",
      "sp.Laube": "Uklija",
      "sp.Kaulbarsch": "Balavac",
      "sp.Wels": "Som",
      "sp.Barbe": "Mrena",
      "sp.Sonnenbarsch": "Sun\u010Danica",
      "sg.truesche.where": "Duboko, hladno dno; zimi bli\u017Ee obali.",
      "sg.truesche.how": "Ribolov na dno no\u0107u s crvom ili trakom ribe.",
      "sg.truesche.best": "Zima (prosinac\u2013velja\u010Da / decembar\u2013februar), no\u0107u.",
      "sg.rotauge.where": "Jata uz obalu, uz rubove trave i molove.",
      "sg.rotauge.how": "Plovak s malom udicom, crvi\u0107, kruh ili kukuruz.",
      "sg.rotauge.best": "Prolje\u0107e i jesen, cijeli dan.",
      "sg.rotfeder.where": "Plitka, zarasla i sun\u010Dana mjesta uz obalu, blizu povr\u0161ine.",
      "sg.rotfeder.how": "Lagani plovak, kruh ili crvi\u0107 na povr\u0161ini.",
      "sg.rotfeder.best": "Ljeto, topli mirni dani.",
      "sg.brachsmen.where": "Dublje ravnice s mekim dnom.",
      "sg.brachsmen.how": "Feeder ili ribolov na dno s primamom; crv, crvi\u0107, kukuruz.",
      "sg.brachsmen.best": "Kasno ljeto i jesen, ve\u010Der i no\u0107.",
      "sg.schleie.where": "Trska i trava, plitka muljevita mjesta.",
      "sg.schleie.how": "Plovak tik iznad dna; crv ili kukuruz.",
      "sg.schleie.best": "Rano ljeto, vrlo rano ujutro.",
      "sg.karpfen.where": "Plitke uvale koje se zagrijavaju i rubovi trave.",
      "sg.karpfen.how": "Ribolov na dno (hair rig), kukuruz ili boilie; strpljenje.",
      "sg.karpfen.best": "Svibanj\u2013rujan (maj\u2013septembar), tople no\u0107i.",
      "sg.alet.where": "Obalne strukture, molovi i u\u0161\u0107a potoka.",
      "sg.alet.how": "Plovak s kruhom ili mali leptir.",
      "sg.alet.best": "Od prolje\u0107a do jeseni.",
      "sg.hasel.where": "Uz obalu u teku\u0107oj ili nemirnoj vodi.",
      "sg.hasel.how": "Fini plovak, crvi\u0107.",
      "sg.hasel.best": "Prolje\u0107e i jesen.",
      "sg.laube.where": "Velika jata na povr\u0161ini, oko molova.",
      "sg.laube.how": "Vrlo lagani plovak, sitna udica, crvi\u0107; lovi se i kao mamac.",
      "sg.laube.best": "Ljeto, cijeli dan.",
      "sg.kaulbarsch.where": "Dno, kamenje i stupovi molova; zajedno s grge\u010Dom.",
      "sg.kaulbarsch.how": "Mali drop shot ili crv ispod plovka.",
      "sg.kaulbarsch.best": "Cijele godine, osobito u jesen.",
      "sg.wels.where": "Duboke rupe, luke i oko struktura.",
      "sg.wels.how": "Te\u0161ka oprema; mrtva riba ili veliki mamac na dno; jaka struna.",
      "sg.wels.best": "Ljetne no\u0107i.",
      "sg.barbe.where": "Struja preko \u0161ljunka; uglavnom na u\u0161\u0107ima (Obersee).",
      "sg.barbe.how": "Ribolov na dno; crv ili sir.",
      "sg.barbe.best": "Ljeto, nave\u010Der.",
      "sg.sonnenbarsch.where": "Plitka, topla, zarasla obala.",
      "sg.sonnenbarsch.how": "Mali plovak i crv.",
      "sg.sonnenbarsch.best": "Ljeto.",
      "sg.present": "Vrste zabilje\u017Eene u ovom jezeru",
      "sg.minor": "Ostale zabilje\u017Eene vrste malo zanimljive ribi\u010Dima: {list}",
      "sg.noRule": "U ovom izvoru nema posebnog pravila za ovu vrstu",
      "sg.rigs": "Prikladne monta\u017Ee",
      "sg.fish": "Ribe",
      "sg.tackle": "Monta\u017Ee",
      "rig.jig.name": "Jig",
      "rig.jig.what": "Gumeni shad na olovnoj glavi, vodi se skokovima po dnu.",
      "rig.jig.use": "5\u201328 g; mali shad za grge\u010Da, veliki za smu\u0111a/\u0161tuku.",
      "rig.dropshot.name": "Drop shot",
      "rig.dropshot.what": "Olovo na samom kraju, udica 20\u201360 cm iznad; mamac treperi tik iznad dna.",
      "rig.dropshot.use": "Olovo 7\u201320 g, mekani mamac 5\u201310 cm.",
      "rig.carolina.name": "Carolina rig",
      "rig.carolina.what": "Klizno olovo, perla i okretica; dugi predvez ostavlja mamac slobodnim.",
      "rig.carolina.use": "10\u201325 g, predvez 60\u2013100 cm; dobro pri svje\u017Eem vjetru.",
      "rig.texas.name": "Texas rig",
      "rig.texas.what": "Olovo u obliku metka odmah ispred mamca, vrh udice skriven u mamcu; ne zapinje.",
      "rig.texas.use": "7\u201314 g; izme\u0111u kamenja i trave.",
      "rig.spinner.name": "Leptir / blinkerica",
      "rig.spinner.what": "Metalni mamac koji se vrti ili nji\u0161e; privla\u010Di vibracijom i odsjajem.",
      "rig.spinner.use": "5\u201330 g; ravnomjerno vo\u0111enje ili s pauzama.",
      "rig.wobbler.name": "Crankbait / jerkbait",
      "rig.wobbler.what": "Tvrda imitacija ribe, plutaju\u0107a ili tonu\u0107a; usna odre\u0111uje dubinu.",
      "rig.wobbler.use": "7\u201315 cm; \u010Deli\u010Dni predvez za \u0161tuku.",
      "rig.pose.name": "Plovak",
      "rig.pose.what": "Plovak dr\u017Ei mamac na odabranoj dubini i pokazuje griz.",
      "rig.pose.use": "Tanka struna, mala udica; crvi\u0107, crv, kruh, kukuruz.",
      "rig.grund.name": "Dno / feeder",
      "rig.grund.what": "Olovo ili hranilica le\u017Ei na dnu, a mamac \u010Deka ondje.",
      "rig.grund.use": "Deverika, \u0161aran, mani\u0107, mrena; s primamom.",
      "rig.hegene.name": "Hegene (sistem nimfi)",
      "rig.hegene.what": "Nekoliko malih nimfi na jednoj struni, vode se polako okomito.",
      "rig.hegene.use": "Ozimica i zlatov\u010Dica; uglavnom s \u010Damca.",
      "rig.koederfisch.name": "Mrtva riba",
      "rig.koederfisch.what": "Mrtva riba na plovku ili na dnu; za grabe\u017Eljivce.",
      "rig.koederfisch.use": "\u0160tuka, smu\u0111, som; \u010Deli\u010Dni predvez (\u0161tuka).",
      "tg.label": "Ciljana riba",
      "tg.all": "Sve",
      "why.title": "Za\u0161to?",
      "why.best": "Najbolje vrijeme za {species} u {time}: ",
      "why.minus": "Protiv: ",
      "pot.go": "Idi na ovo mjesto",
      "pot.calc": "Ra\u010Dunanje\u2026",
      "rng.wind": "dobro 0\u201315",
      "rng.gust": "dobro < 30",
      "rng.rain": "dobro < 0,5 mm/h",
      "rng.water": "dobro {lo}\u2013{hi} \xB0C",
      "jr.quick": "Brzi unos",
      "jr.quickHint": "Dodirni vrstu \u2014 vrijeme, mjesto i vremenski uvjeti spremaju se automatski.",
      "jr.edit": "Uredi",
      "jr.save": "Spremi promjene",
      "jr.added": "{species} spremljeno.",
      "jr.details": "Dodaj detalje",
      "jr.rod": "\u0160tap",
      "jr.rodNone": "Nije odabrano",
      "jr.myRods": "Moja oprema",
      "jr.rodAdd": "Dodaj opremu",
      "jr.rodName": "Naziv (npr. Spin 2,40 m 10\u201330 g)",
      "jr.rodHint": "Neobavezno: dodaj svoju opremu da vidi\u0161 koji je \u0161tap \u0161to ulovio.",
      "jr.photoRemove": "Ukloni fotografiju",
      "jr.empty": "Jo\u0161 nema zapisa. Dodirni vrstu iznad za prvi ulov.",
      "jr.byRod": "Po \u0161tapu",
      "hl.ok": "Provjera podataka: svih {n} provjera pro\u0161lo",
      "hl.warn": "Provjera podataka: {n} upozorenje/a \u2014 oprezno s pogo\u0111enim vrijednostima",
      "hl.what": "Pri svakom dolasku podataka vrijednosti se provjeravaju (uvjerljivi rasponi, a\u017Eurnost, slaganje prognoze i mjerenja); neispravne vrijednosti se odbacuju. Poslu\u017Eitelj svaki sat radi istu provjeru.",
      "hl.device": "Provjere na ovom ure\u0111aju",
      "hl.server": "Provjera poslu\u017Eitelja",
      "hl.serverNA": "Provjera poslu\u017Eitelja jo\u0161 nije dostupna.",
      "hl.title": "Provjera podataka",
      "fd.gustFeel": "Udari {v} km/h \u2014 struna se savija, grizovi se slabo osjete.",
      "fd.waves.high": "Procijenjeni valovi ~{cm} cm ({km} km otvorene vode) \u2014 te\u0161ko s obale s laganom opremom.",
      "fd.onshoreNeutral": "Vjetar prema obali; prednost nestaje kad valovi narastu.",
      "jr.blank": "Danas bez ribe",
      "jr.blankHours": "Koliko sati?",
      "jr.blankSaved": "Izlazak bez ulova spremljen ({h} h).",
      "jr.blankWhy": "Zapi\u0161i i dane bez ulova: aplikacija u\u010Di koji uvjeti nisu uspjeli.",
      "jr.official": "Ovaj dnevnik je samo na ovom ure\u0111aju i ne zamjenjuje slu\u017Ebenu statistiku ulova kantona. Ako kanton tra\u017Ei prijavu ulova, napravi je dodatno slu\u017Ebenim putem.",
      "jr.officialApp": "Slu\u017Ebena aplikacija kantona",
      "jr.noFish": "Bez ribe",
      "jr.hours": "{h} h",
      "m.layerOsm": "Molovi i ribolovna mjesta (OSM)",
      "m.osmFishing": "Ribolovno mjesto (OSM)",
      "m.osmPier": "Mol (OSM)",
      "m.outsideCH": "\u010Cini se da je ova to\u010Dka izvan \u0160vicarske.",
      "m.autoName": "Obala {lake}",
      "m.geoDenied": "Pristup lokaciji odbijen. iPhone: Postavke \u203A Privatnost \u203A Lokacijske usluge \u203A Safari \u203A \u201ETijekom kori\u0161tenja aplikacije\u201D.",
      "m.searchPh": "Tra\u017Ei mjesto ili jezero (npr. Spiez, Thunersee)",
      "m.noResult": "Nema rezultata.",
      "m.canton": "Kanton {c}",
      "m.depthHere": "dubina (swissBATHY3D)",
      "m.noDepthHere": "ovdje nema mjerenja (kopno ili manje od 5 m)",
      "m.onWater": "Ova to\u010Dka je na jezeru, {m} m od obale. Pri spremanju se premje\u0161ta na najbli\u017Eu obalu.",
      "m.addedSnapped": "Dodano i odabrano. To\u010Dka premje\u0161tena na najbli\u017Eu obalu ({m} m).",
      "m.noDepthShort": "nema karte dubine",
      "m.resolving": "Provjera izvora podataka za ovu to\u010Dku\u2026",
      "m.notLake": "Ova to\u010Dka nije unutar 600 m od jezera. Vremenska prognoza radi; voda, dubina i pravila ovdje nisu dostupni (rijeke jo\u0161 nisu podr\u017Eane).",
      "m.hintCH": "Dodirni kartu, potra\u017Ei mjesto ili koristi svoju lokaciju. Mjesta mo\u017Ee\u0161 spremiti bilo gdje u \u0160vicarskoj; svako mjesto pokazuje koji su podaci dostupni.",
      "m.aboutCH": "Obrisi jezera: BAFU/swisstopo VECTOR25. Dubina: swisstopo swissBATHY3D (22 izmjerena jezera, samo ispod ~5 m). Temperatura vode: Eawag Alplakes (3D ili 1D model). Vodostaj: BAFU. Izmjereni vjetar: najbli\u017Ea stanica MeteoSwiss.",
      "m.osmNote": "Naran\u010Daste to\u010Dke su podaci zajednice OpenStreetMap (molovi, ribolovna mjesta). Pristup i dozvola za ribolov nisu provjereni \u2014 provjeri na licu mjesta.",
      "rg.lake": "Jezero",
      "rg.max": "najve\u0107a dubina {m} m",
      "rg.noLake": "Nema jezera u blizini",
      "rg.forecast": "Vremenska prognoza",
      "rg.forecastV": "MeteoSwiss ICON-CH1/CH2 + ECMWF (Open-Meteo)",
      "rg.wind": "Izmjereni vjetar",
      "rg.windV": "Stanica {name} \xB7 {km} km",
      "rg.windNone": "Nema stanice unutar 30 km \u2014 samo prognoza",
      "rg.water": "Temperatura vode",
      "rg.water3d": "Eawag 3D model (za ovu to\u010Dku)",
      "rg.water1d": "Eawag 1D model (prosjek jezera)",
      "rg.waterNone": "Nema modela za ovo jezero",
      "rg.level": "Vodostaj",
      "rg.levelV": "Mjerenje BAFU \xB7 {name}",
      "rg.levelNominal": "Ne mjeri se \u2014 nominalno {m} m (VECTOR25)",
      "rg.levelNone": "\u2014",
      "rg.depth": "Karta dubine",
      "rg.depthYes": "swissBATHY3D dostupan",
      "rg.depthNo": "Nema izmjerene dubine za ovu to\u010Dku",
      "rg.shore": "Smjer obale",
      "rg.shoreV": "gleda na jezero pod {deg}\xB0 (prema obrisu)",
      "rg.rules": "Pravila ribolova",
      "rg.rulesYes": "Provjereno u izvoru ({stand})",
      "rg.rulesNo": "Jo\u0161 nije provjereno u aplikaciji \u2014 slijedi kantonalna pravila",
      "bs.title": "Najbolja mjesta s obale na ovom jezeru",
      "bs.pier": "Mol",
      "bs.shore": "Obala {lake}",
      "bs.shoreShort": "Obala",
      "bs.depth": "{d} m na dometu zaba\u010Daja",
      "bs.faces": "gleda na {dir}",
      "bs.none": "Za ovaj sat nije bilo mogu\u0107e izra\u010Dunati prikladno mjesto s obale.",
      "bs.note": "Izra\u010Dunato za odabrani sat: smjer obale i put vjetra preko jezera (valovi) prema obrisu jezera, dubina swissBATHY3D gdje postoji, vremenska prognoza. Molovi su iz OpenStreetMapa. Pristup, privatno zemlji\u0161te, za\u0161ti\u0107ena podru\u010Dja i dozvola za ribolov s molova nisu provjereni \u2014 provjeri na licu mjesta.",
      "cp.0": "sjever",
      "cp.1": "sjeveroistok",
      "cp.2": "istok",
      "cp.3": "jugoistok",
      "cp.4": "jug",
      "cp.5": "jugozapad",
      "cp.6": "zapad",
      "cp.7": "sjeverozapad",
      "lr.conflict": "Izvori se ne sla\u017Eu",
      "lr.closedNow": "Sada lovostaj",
      "lr.noMin": "bez najmanje mjere",
      "lr.noClosed": "bez lovostaja",
      "lr.perDay": "{n} dnevno",
      "lr.noLimit": "bez dnevnog ograni\u010Denja",
      "lr.source": "Slu\u017Ebeni izvor",
      "lr.notes": "Bilje\u0161ke iz izvora (izvorni tekst)",
      "lr.notesHint": "Citati iz slu\u017Ebenog teksta i bilje\u0161ke istra\u017Eivanja; dijelom na njema\u010Dkom/engleskom, nisu prevedeni.",
      "lr.hAny": "U izvoru nema vremenskog ograni\u010Denja",
      "lr.hWindow": "Dozvoljeno {s1}\u2013{s2} po ljetnom vremenu \xB7 {w1}\u2013{w2} po zimskom vremenu",
      "lr.hSun": "Od {b} min prije izlaska do {a} min nakon zalaska sunca",
      "lr.hSun0": "Od izlaska do zalaska sunca",
      "lr.hBan": "{f}\u2013{to}: zabranjeno {a}\u2013{b}",
      "lr.hBanAll": "Cijele godine: zabranjeno {a}\u2013{b}",
      "lr.hours": "Vrijeme",
      "lr.hoursNA": "U izvoru nije prona\u0111eno pravilo o vremenu za ovo jezero.",
      "lr.hoursApp": "aplikacija ove sate ozna\u010Dava kao \u201Enije dozvoljeno\u201D",
      "lr.free": "Obala bez dozvole",
      "lr.freeYes": "Slobodno (uz uvjete)",
      "lr.freeNo": "Potrebna dozvola",
      "lr.freeNA": "Nije provjereno",
      "lr.patent": "Dozvola",
      "lr.buy": "Slu\u017Ebena stranica za kupnju",
      "lr.sanaYes": "Obavezno",
      "lr.sanaNo": "Nije obavezno",
      "lr.sanaNA": "Ovisi o dozvoli / nije provjereno",
      "lr.gear": "Pravila o opremi",
      "lr.open": "Otvorena pitanja ({n})",
      "lr.sources": "Izvori ({n})",
      "lr.disclaimer": "Vrijednosti preuzete iz slu\u017Ebenih tekstova i prikazane s izvorom (istra\u017Eivanje 04.11.2026). Uvijek vrijedi aktualni tekst kantona; za\u0161ti\u0107ene i zabranjene zone (karte) ovdje nisu uklju\u010Dene.",
      "lr.notInApp": "Pravila za {lake} jo\u0161 nisu provjerena u aplikaciji. Prije ribolova pro\u010Ditaj stranicu o ribolovu kantona.",
      "lr.noLakeHere": "Odabrano mjesto nije na jezeru.",
      "lr.federal": "Savezna osnova (cijela \u0160vicarska)",
      "lr.federalText": "VBGF: jegulja (Aal) i podust (Nase) ne smiju se loviti. Potvrda o osposobljenosti SaNa obavezna je za godi\u0161nje dozvole. \u017Diva riba kao mamac samo gdje kanton dopu\u0161ta; udice s kontrakukom samo za vlasnike SaNa i samo gdje kanton dopu\u0161ta. Najmanje mjere: pastrva 35 cm (ve\u0107a jezera ispod 800 m, ina\u010De 22), zlatov\u010Dica 22, ozimica 25, lipljen 28 cm \u2014 kantoni mogu biti stro\u017Ei.",
      "leg.lakeNoneCH": "U aplikaciji nema provjerenih pravila za ovo mjesto \u2014 slijedi kantonalna pravila.",
      "sg.presentSrc": "Vrste zabilje\u017Eene u ovom jezeru ({n}): Eawag {title}, {year}.",
      "sg.presentNA": "Popis vrsta za ovo jezero nije provjeren. Prikazane su vrste navedene u kantonalnim pravilima \u2014 to ne zna\u010Di da \u017Eive u jezeru.",
      "sg.notCaught": "nije ulovljena u istra\u017Eivanju",
      "sg.rulesFrom": "Pravila: {lake} ({stand}). Detalji i izvori: {path}.",
      "w.title": "Znaj kada grize.",
      "w.lead": "Procjena iz sata u sat za tvoju obalu u \u0160vicarskoj \u2014 slu\u017Ebeni podaci, s izvorima.",
      "w.b1": "Dijelovi dana: vjetar, udari, valovi, ki\u0161a, svjetlo i tlak procijenjeni zajedno",
      "w.b2": "Mjerenja: najbli\u017Ea stanica MeteoSwiss, vodostaj BAFU, temperatura vode Eawag",
      "w.b3": "Karta dubine (swissBATHY3D) i najbolja mjesta s obale na jezeru",
      "w.b4": "Pravila sa slu\u017Ebenim izvorom za 36 jezera; sve neprovjereno jasno je ozna\u010Deno",
      "w.gps": "Koristi moju lokaciju",
      "w.map": "Odaberi na karti ili po imenu",
      "w.skip": "Nastavi s primjerom (Au, Cirisko jezero)",
      "w.noLakeNear": "Nema jezera unutar 600 m. Odaberi obalu na karti.",
      "w.honest": "Ocjena grizenja je procjena, nije jamstvo. Uvijek vrijede aktualna pravila kantona.",
      "d.noteNoLake": "Ova to\u010Dka nije na obali jezera: vrijedi samo vremenska prognoza.",
      "d.noteNoRules": "{lake}: pravila i popis vrsta nisu provjereni u aplikaciji. Ocjena koristi vrijeme i smjer obale; pretpostavljene vrste grge\u010D/\u0161tuka.",
      "d.noteNoSpecies": "{lake}: slu\u017Ebeni tekst nema pravila po vrstama, a popis vrsta nije provjeren. Ocjena pretpostavlja grge\u010Da/\u0161tuku.",
      "d.noteSpecies": "Popis vrsta za ovo jezero ne temelji se na istra\u017Eivanju (vrste iz kantonalnih pravila).",
      "d.dayOver": "Danas vi\u0161e nema dozvoljenih sati",
      "d.dayClosed": "Ovog dana nema dozvoljenih sati",
      "dayT.window": "Kratak dobar termin",
      "rng.rainMax": "maks. {max} mm/h",
      "lr.oldText": "Napomena: najnoviji prona\u0111eni slu\u017Ebeni tekst je {stand} (prije 2024). Mo\u017Eda postoji novija verzija \u2014 provjeri kod kantona.",
      "set.theme": "Tema boja",
      "th.alpine": "Alpsko jutro",
      "th.lagoon": "Laguna",
      "th.sunset": "Zalazak sunca",
      "th.glacier": "Ledenjak",
      "th.classic": "Klasi\u010Dno",
      "set.title": "Postavke",
      "nav.go": "Upute za put",
      "tr.title": "Tlak i vjetar \xB7 3 dana",
      "tr.hint": "Dodirni ili povuci prstom po grafikonu za vrijednosti.",
      "set.lang": "Jezik",
      "rules.protected": "Za\u0161ti\u0107eno",
      "t.length": "Du\u017Eina",
      "t.cast": "Baca\u010Dka te\u017Eina",
      "t.suits": "Prikladno za: {list}",
      "t.note": "Ne prekora\u010Duj najve\u0107u baca\u010Dku te\u017Einu; za \u0161tuku uvijek koristi \u010Deli\u010Dni predvez.",
      "v.title": "Provjera prognoze (prema mjerenju u W\xE4denswilu)",
      "v.loading": "U\u010Ditavanje\u2026",
      "v.err": "Podaci za provjeru nisu dostupni: {e}",
      "v.empty": "Jo\u0161 nema dovoljno podataka ({s} prognoza, {o} mjerenja). Podaci se prikupljaju svaki sat.",
      "v.model": "Model",
      "v.lead": "Unaprijed",
      "v.mae": "Prosje\u010Dna gre\u0161ka",
      "v.bias": "Pristranost",
      "v.dir": "Gre\u0161ka smjera",
      "v.note": "Gre\u0161ka = prognoza \u2212 mjerenje (km/h). Gre\u0161ka smjera je kru\u017Ena; sati ispod 3,6 km/h isklju\u010Deni. Kopnena stanica ne predstavlja to\u010Dno luku.",
      "lead.0": "0\u20136 h",
      "lead.1": "6\u201312 h",
      "lead.2": "12\u201324 h",
      "lead.3": "24\u201348 h",
      "lead.4": "48+ h",
      "s.title": "Izvori podataka",
      "s.labels": "Svaka vrijednost ozna\u010Dena je porijeklom: Izmjereno \xB7 Prognoza \xB7 Model \xB7 Izra\u010Dunato \xB7 Iskustveno pravilo \xB7 Povijest \xB7 Nema podataka. Podaci koji nedostaju nikad se ne izmi\u0161ljaju.",
      "s.version": "Verzija {v} \xB7 build {d}",
      "moon.0": "Mla\u0111ak",
      "moon.1": "Rastu\u0107i srp",
      "moon.2": "Prva \u010Detvrt",
      "moon.3": "Rastu\u0107i mjesec",
      "moon.4": "Pun mjesec",
      "moon.5": "Opadaju\u0107i mjesec",
      "moon.6": "Zadnja \u010Detvrt",
      "moon.7": "Opadaju\u0107i srp",
      "rod.bigl": "Toray 40T karbon \xB7 rola 2000, ko\u010Dnica 6 kg, 5+1 le\u017Eajeva \xB7 pletenica 8 niti 0,14 mm",
      "rod.wxm": "30T + 24T karbon, akcija moderate fast \xB7 10 Seaguide prstenova \xB7 rola 4000, ko\u010Dnica 9 kg, 5,2:1",
      "rod.biglFor": "Jig za grge\u010Da, drop shot, Carolina, Texas, lagani jig za smu\u0111a",
      "rod.wxmFor": "Te\u0161ki jigovi, smu\u0111, mamci za \u0161tuku (s \u010Deli\u010Dnim predvezom)",
      "ta.title": "Cilj: {species}",
      "ta.compare": "Na koju ribu danas?",
      "ta.compareNote": "Dodirni \u2192 detaljna analiza za tu ribu. Ocjena je iskustveno pravilo.",
      "ta.noWindow": "nema jasno dobrog termina",
      "ta.verdict": "Procjena",
      "ta.peak": "najbolje u {time} ({s})",
      "ta.when": "Dobri sati",
      "ta.depth": "Dubina",
      "ta.depthV": "u ovoj sezoni obi\u010Dno {a}\u2013{b} m danju, {c}\u2013{d} m u zoru/sumrak",
      "ta.reachOk": "odavde se zaba\u010Dajem dose\u017Ee ~{d} m",
      "ta.reachNo": "odavde zaba\u010Dajem samo ~{d} m \u2014 odaberi dublju obalu/mol",
      "ta.reachNA": "dubina ove to\u010Dke nije izmjerena",
      "ta.waterIn": "u omiljenom rasponu ({lo}\u2013{hi} \xB0C)",
      "ta.waterCold": "ispod omiljenog raspona ({lo}\u2013{hi} \xB0C) \u2014 vodi sporo",
      "ta.waterWarm": "iznad omiljenog raspona ({lo}\u2013{hi} \xB0C) \u2014 lovi dublje",
      "ta.legal": "Pravilo",
      "ta.note": "Rasponi dubine i temperature su op\u0107e ribolovno iskustvo (iskustveno pravilo), nisu izmjereni za ovo jezero.",
      "tech.e-jig": "Jig (shad)",
      "techS.e-jig": "Shad 5\u20137 cm, jig glava 5\u201312 g, udica #2\u20131/0",
      "techR.e-jig": "Pusti da dotakne dno, 1\u20132 kratka skoka, opet na dno; ve\u0107ina zagriza do\u0111e pri padu.",
      "techW.e-jig": "Metoda za sva godi\u0161nja doba; kamenje, stepenice i strme ivice.",
      "tech.e-dropshot": "Drop shot",
      "techS.e-dropshot": "Olovo 7\u201314 g dolje, udica #4\u2013#1 20\u201350 cm iznad, tanki mamac 5\u20138 cm",
      "techR.e-dropshot": "Olovo na dnu; tresi mamac na mjestu, povuci nekoliko cm, duge pauze.",
      "techW.e-dropshot": "Hladna voda i duboka, mirna mjesta; jedna od najboljih za zimskog grge\u010Da.",
      "tech.e-carolina": "Carolina rig",
      "techS.e-carolina": "Klizno olovo 10\u201320 g + perla + vrtuljka, fluorokarbon predvez 60\u2013100 cm, mamac 5\u20137 cm",
      "techR.e-carolina": "Polako vuci po dnu s pauzama; mamac lebdi iza olova.",
      "techW.e-carolina": "Po vjetru i za pretra\u017Eivanje \u0161irokog ravnog dna.",
      "tech.e-texas": "Texas rig",
      "techS.e-texas": "Olovo metak 7\u201314 g, offset udica skrivena u mamcu (bez zapinjanja)",
      "techR.e-texas": "Kratki skokovi kroz kamenje i travu, preko prepreka.",
      "techW.e-texas": "Ljeto i jesen, pli\u0107aci s travom i kamenjem.",
      "tech.e-spinner": "Vrtilica / mala varalica",
      "techS.e-spinner": "Vrtilica veli\u010Dine 1\u20133 ili varalica 5\u201312 g",
      "techR.e-spinner": "Ravnomjerno namotavanje uz promjene brzine; list se mora vrtjeti.",
      "techW.e-spinner": "Aktivni grge\u010D u toploj vodi; plitka obala, jutro i ve\u010Der.",
      "tech.e-crank": "Mali wobler (crank)",
      "techS.e-crank": "Wobler 4\u20137 cm plitkog ili srednjeg ronjenja",
      "techR.e-crank": "Ravnomjerno namotavanje, dotakni kamenje, kratke pauze.",
      "techW.e-crank": "Topla voda, pli\u0107aci i ivice.",
      "tech.e-pose": "Plovak + glista",
      "techS.e-pose": "Tanki plovak (te\u017Eina zabacivanja 7\u201312 g), udica #8\u2013#12, glista ili crvi\u0107i malo iznad dna",
      "techR.e-pose": "Neka mamac miruje; kad plovak potone, sa\u010Dekaj nekoliko sekundi, pa kontriraj.",
      "techW.e-pose": "Prirodni mamac; radi i u hladnoj vodi i po mirnom vremenu.",
      "tech.z-jig": "Jig (smu\u0111)",
      "techS.z-jig": "Shad 10\u201312 cm, jig glava 14\u201328 g",
      "techR.z-jig": "Korak po korak uz dodir dna: 2 okreta ma\u0161inice, pusti da padne; zagrizi dolaze pri padu.",
      "techW.z-jig": "Duboke ivice, ve\u010Der i no\u0107; najbolje doba jesen.",
      "tech.z-dropshot": "Drop shot (smu\u0111)",
      "techS.z-dropshot": "Olovo 10\u201320 g, udica #1\u20132/0, tanki mamac 7\u201310 cm, predvez 30\u201360 cm",
      "techR.z-dropshot": "Vodi vrlo polako na mjestu, duge pauze.",
      "techW.z-dropshot": "Hladna voda, smu\u0111 danju stoji duboko.",
      "tech.z-wobbler": "Tanki wobler (no\u0107)",
      "techS.z-wobbler": "Tanki wobler 9\u201313 cm plitkog ronjenja",
      "techR.z-wobbler": "Vrlo sporo i ravnomjerno uz plitku obalu.",
      "techW.z-wobbler": "No\u0107u i u sumrak smu\u0111 izlazi u pli\u0107ak; toplo doba godine.",
      "tech.z-deadbait": "Mrtva riba (dno)",
      "techS.z-deadbait": "Mrtva riba mamac, klizno olovo 15\u201330 g, fluorokarbon predvez, udica #1\u20132/0",
      "techR.z-deadbait": "Ostavi na dnu s labavim najlonom; pri zagrizu daj nekoliko sekundi.",
      "techW.z-deadbait": "Ve\u010Der i no\u0107, hladna voda; pravila za ribu mamac razlikuju se po jezeru.",
      "tech.h-shad": "Veliki shad (\u0161tuka)",
      "techS.h-shad": "Shad 10\u201318 cm, jig glava 15\u201330 g, \u010Deli\u010Dni predvez",
      "techR.h-shad": "Uz dodir dna ili valovito u srednjoj vodi, s pauzama.",
      "techW.h-shad": "Jesen i zima, dublje ivice.",
      "tech.h-spinner": "Vrtilica / varalica (\u0161tuka)",
      "techS.h-spinner": "Velika vrtilica veli\u010Dine 4\u20135 ili varalica 15\u201330 g, \u010Deli\u010Dni predvez",
      "techR.h-spinner": "Ravnomjerno uz rub trave, povremeno trzaj.",
      "techW.h-spinner": "Toplo doba, plitka obala s travom.",
      "tech.h-jerk": "Jerkbait / wobler",
      "techS.h-jerk": "Jerkbait ili wobler 10\u201315 cm, \u010Deli\u010Dni predvez",
      "techR.h-jerk": "Ritmi\u010Dni trzaji i pauze; ve\u0107ina zagriza do\u0111e u pauzi.",
      "techW.h-jerk": "Kasno prolje\u0107e i jesen, plitke ivice.",
      "tech.h-deadbait": "Mrtva riba (plovak)",
      "techS.h-deadbait": "Mrtva riba ispod plovka, \u010Deli\u010Dni predvez, sistem s trokukama",
      "techR.h-deadbait": "Ostavi uz rub trave; kad plovak krene, kratko sa\u010Dekaj, pa kontriraj.",
      "techW.h-deadbait": "Hladna voda i zima; pravila za ribu mamac razlikuju se po jezeru.",
      "tk.r.tooShallow": "Samo ~{d} m u dometu: ova metoda tra\u017Ei najmanje {need} m.",
      "tk.r.deepShallowLure": "~{d} m duboko: ovaj plitki mamac radi samo uz ivicu.",
      "tk.r.deepGood": "~{d} m dubine u dometu: dobro za metodu po dnu.",
      "tk.r.coldSlow": "Voda {t} \xB0C: riba je spora, spora prezentacija ima prednost.",
      "tk.r.coldFast": "Voda {t} \xB0C: brzi mamci su slabi u hladnoj vodi.",
      "tk.r.coolSlow": "Voda {t} \xB0C: spora prezentacija malo bolja.",
      "tk.r.coolFast": "Voda {t} \xB0C: malo hladno za brze mamce.",
      "tk.r.warmFast": "Voda {t} \xB0C: riba aktivna, brzi mamci rade.",
      "tk.r.warmSlow": "Voda {t} \xB0C: vrlo spora prezentacija manje potrebna u toploj vodi.",
      "tk.r.noTemp": "Temperatura vode nepoznata: nije ocijenjena.",
      "tk.r.windHard": "Vjetar {w} km/h: kontrola najlona te\u0161ka s ovom metodom.",
      "tk.r.windGood": "Vjetar {w} km/h: te\u0161ka metoda po dnu dobro podnosi vjetar.",
      "tk.r.calmFinesse": "Mirno: idealno za finu prezentaciju.",
      "tk.r.nightMethod": "Mrak: ovo je no\u0107na metoda.",
      "tk.r.nightOnly": "Danju: ova metoda djeluje u mraku.",
      "tk.r.lightBad": "Slabo pri ovom svjetlu: vizuelni mamci no\u0107u malo poma\u017Eu.",
      "tk.r.lowLight": "Malo svjetla: dobro vrijeme za pokretne mamce.",
      "tk.r.season": "Poznata djelotvorna metoda u ovo doba godine.",
      "tk.r.baitRule": "Riba mamac: \u017Eiva je zabranjena na mnogim jezerima, a i mrtva je regulirana; provjeri pravila jezera.",
      "tk.alts": "Druge prikladne metode",
      "bd.all": "Prika\u017Ei svih {n} postignu\u0107a",
      "cm.todayOne": "1 ulov danas",
      "cm.foryou": "Za tebe",
      "cm.todayT": "Gdje sada grize?",
      "cm.todayN": "{n} ulova danas",
      "cm.question": "Pitanje",
      "cm.answer": "Odgovori",
      "cm.reply": "Odgovori",
      "cm.replyingTo": "Odgovor za {name}",
      "cm.kindCatch": "Ulov",
      "cm.kindQ": "Pitaj sve",
      "cm.qLabel": "Tvoje pitanje",
      "cm.qPh": "npr. \u0160to sada radi za grge\u010Da na {lake}?",
      "cm.qSend": "Pitaj",
      "cm.qShort": "Napi\u0161i pitanje malo detaljnije (min. 8 znakova).",
      "cm.act.reply": "{name} ti je odgovorio:",
      "cm.act.mention": "{name} te spomenuo:",
      "cm.act.post": "{name} je podijelio ulov",
      "n.social": "Zajednica: Petri Heil, komentari, pratitelji (maks. 2 dnevno)",
      "push.s.title": "Bisszyt zajednica",
      "push.s.likes": "{n}\xD7 Petri Heil za tvoj ulov",
      "push.s.comments": "{n} novih komentara",
      "push.s.follows": "{n} novih pratitelja",
      "push.s.post1": "{name} je podijelio ulov",
      "push.s.posts": "{n} novih ulova od onih koje prati\u0161",
      "bd.title": "Postignu\u0107a ({n}/{all})",
      "bd.records": "Tvoji rekordi",
      "bd.patterns": "Tvoji obrasci",
      "bd.first": "Prvi ulov",
      "bd.first.d": "Petri Heil \u2013 po\u010Detak!",
      "bd.fish10": "10 riba",
      "bd.fish10.d": "Dvoznamenkasto.",
      "bd.fish50": "50 riba",
      "bd.fish50.d": "Iskusan ribi\u010D s obale.",
      "bd.species3": "3 vrste",
      "bd.species3.d": "Svestran.",
      "bd.species5": "5 vrsta",
      "bd.species5.d": "Kolekcionar vrsta.",
      "bd.days10": "10 dana ribolova",
      "bd.days10.d": "Upornost se isplati.",
      "bd.days30": "30 dana ribolova",
      "bd.days30.d": "Jezero te zna.",
      "bd.early": "Ranoranilac",
      "bd.early.d": "Ulov prije 7 sati.",
      "bd.late": "Ve\u010Dernji ribi\u010D",
      "bd.late.d": "Ulov nakon 20 sati.",
      "bd.bigEgli": "Grge\u010D 30 cm+",
      "bd.bigEgli.d": "Pravi primjerak!",
      "bd.bigHecht": "\u0160tuka 70 cm+",
      "bd.bigHecht.d": "Svaka \u010Dast!",
      "bd.bigZander": "Smu\u0111 60 cm+",
      "bd.bigZander.d": "Majstor staklastog oka.",
      "bd.honest": "Po\u0161ten dnevnik",
      "bd.honest.d": "5 dana bez ulova upisano \u2013 tako aplikacija najvi\u0161e u\u010Di.",
      "bd.photos": "Fotograf",
      "bd.photos.d": "5 ulova s fotografijom.",
      "bite.more": "Vi\u0161e: za\u0161to, alternative, pravila",
      "cm.postGone": "Ova objava vi\u0161e nije dostupna.",
      "cm.blocked": "Blokirano \u2013 vi\u0161e ne\u0107e\u0161 vidjeti ovu osobu.",
      "cm.activity": "Aktivnost",
      "cm.following": "Pratim",
      "cm.allFish": "Sve ribe",
      "cm.top": "Ulovi tjedna",
      "cm.followEmpty": "Jo\u0161 prazno. Dodirni profil \u2192 \u201EPrati\u201C da ovdje vidi\u0161 njegove ulove.",
      "cm.rulesT": "Pravila zajednice",
      "cm.rule1": "Samo vlastite fotografije i pravi ulovi.",
      "cm.rule2": "Po\u0161tovanje: bez uvreda, mr\u017Enje ili uznemiravanja \u2013 nulta tolerancija.",
      "cm.rule3": "Po\u0161tuj lovostaj, minimalne mjere i zakon \u2013 bez objava koje pokazuju prekr\u0161aje.",
      "cm.rule4": "Bez reklama, spama i tu\u0111ih privatnih podataka.",
      "cm.rule5": "Prijavi preko \u201E\xB7\xB7\xB7\u201C: prijave pregledamo u roku od 24 sata i uklanjamo sadr\u017Eaj i ra\u010Dune koji kr\u0161e pravila. Mo\u017Ee\u0161 blokirati bilo koga.",
      "cm.rulesOk": "Sla\u017Eem se",
      "cm.water": "Voda",
      "cm.air": "Zrak",
      "cm.wind": "Vjetar",
      "cm.linkCopied": "Link kopiran",
      "cm.share": "Podijeli",
      "cm.block": "Blokiraj",
      "cm.unblock": "Odblokiraj",
      "cm.blockedInfo": "Blokirao si ovu osobu.",
      "cm.offensive": "Molimo bez uvreda \u2013 tekst nije poslan.",
      "cm.catches": "ulova",
      "cm.followers": "pratitelja",
      "cm.followingN": "prati",
      "cm.follow": "Prati",
      "cm.unfollow": "Prati\u0161 \u2713",
      "cm.noActivity": "Jo\u0161 ni\u0161ta. Podijeli ulov \u2013 ovdje se pojavljuju Petri Heil, komentari i pratitelji.",
      "cm.act.like": "{name} ka\u017Ee Petri Heil",
      "cm.act.comment": "{name} je komentirao:",
      "cm.act.follow": "{name} te sada prati",
      "cm.method": "Metoda",
      "cm.condAdd": "Prika\u017Ei uvjete",
      "set.support": "Pomo\u0107 i kontakt",
      "set.supportB": "Pitanja, gre\u0161ke ili problem u zajednici? Pi\u0161i nam.",
      "sp.Aal": "Jegulja",
      "sp.Nase": "Podust",
      "sp.Regenbogenforelle": "Kalifornijska pastrva",
      "am.title": "Moj ribolov",
      "am.intro": "Da svaki savjet odgovara tebi: s dozvolom ili bez, tvoje metode, tvoje ribe, tvoji \u0161tapovi.",
      "am.open": "Prilagodi moj ribolov (dozvola, metode, \u0161tapovi)",
      "am.permitT": "Dozvola",
      "am.permitQ": "Na {lake} pecam:",
      "am.patent": "s dozvolom",
      "am.free": "bez dozvole",
      "am.unknown": "ne znam",
      "am.withPatent": "s dozvolom",
      "am.withoutPatent": "bez dozvole (slobodni ribolov)",
      "am.onlyPatent": "Na {lake} ribolov je dozvoljen samo s dozvolom (nema slobodnog ribolova za odrasle).",
      "am.freeUnclear": "Slu\u017Ebeni tekstovi ne ka\u017Eu jasno smije li se na {lake} pecati bez dozvole (nije provjereno). Zato ra\u010Dunamo s dozvolom.",
      "am.buy": "Kupi dozvolu za {lake}",
      "am.f.rods": "najvi\u0161e {n} \u0161tap",
      "am.f.barbless": "jednokraka udica bez kontrakuke",
      "am.f.float": "fiksni plovak obavezan",
      "am.f.noLures": "bez umjetnih mamaca (bez silikonca, jiga, blinkera, voblera)",
      "am.f.luresUnverified": "umjetni mamci: nisu ure\u0111eni slu\u017Ebenim tekstom (nije provjereno) \u2013 bez dozvole ih ne preporu\u010Dujemo",
      "am.f.noBaitfish": "bez riba za mamac",
      "am.f.flies": "mu\u0161ice dozvoljene",
      "am.f.card": "potrebna besplatna karta za slobodni ribolov",
      "am.freeRulesHere": "Bez dozvole na {lake}:",
      "am.hidden": "Skriveno: {n}",
      "am.hiddenFree": "ovdje nije dozvoljeno bez dozvole",
      "am.hiddenUnverified": "bez dozvole nije provjereno",
      "am.noneFree": "Bez dozvole na {lake} za {species} ne ostaje nijedna metoda koja je sigurno dozvoljena.",
      "am.noneMethod": "S odabranim metodama nema prikladne monta\u017Ee za {species}.",
      "am.tryEgli": "Savjet: grge\u010D s prirodnim mamcem (crv ispod plovka) lovi se bez dozvole \u2013 gore odaberi grge\u010Da kao ciljnu ribu.",
      "am.yourRod": "Odgovara tvom \u0161tapu: {rod}",
      "am.methodsT": "\u010Cime peca\u0161?",
      "am.m.natural": "Prirodni mamac",
      "am.md.natural": "Crv, crvi\u0107, tijesto \u2013 s plovkom ili na dnu",
      "am.m.soft": "Silikonac & jig",
      "am.md.soft": "Jig glava sa silikoncem",
      "am.m.finesse": "Finesse",
      "am.md.finesse": "Drop shot, Texas, Carolina",
      "am.m.hard": "Tvrdi mamci",
      "am.md.hard": "Blinker, vobler, jerkbait",
      "am.m.deadbait": "Riba za mamac",
      "am.md.deadbait": "mrtva riba za mamac (gdje je dozvoljeno)",
      "am.targetsT": "Tvoje ribe na {lake}",
      "am.noScore": "Za ovu ribu jo\u0161 ne ra\u010Dunamo vrijeme grizenja; pravila ipak vrijede.",
      "am.rodsT": "Moji \u0161tapovi",
      "am.rodsB": "S te\u017Einom zabacivanja Bisszyt ti ka\u017Ee koji \u0161tap danas uzeti.",
      "am.from": "od g",
      "am.to": "do g",
      "am.private": "Sve ovdje ostaje na tvom telefonu i niko to ne vidi.",
      "tech.e-grund": "Monta\u017Ea na dno + crv",
      "techS.e-grund": "Klizno olovo 10\u201325 g, predveza 50\u201380 cm, jednokraka udica br. 8\u201310, crv ili crvi\u0107i na dnu",
      "techR.e-grund": "\u010Cekaj s blago zategnutim najlonom; na sitne trzaje kratko popusti, pa zasijeci.",
      "techW.e-grund": "Prirodni mamac na dnu; dobro uz vjetar i duboku vodu uz obalu.",
      "gate.tomorrow": "sutra",
      "w.start": "Idemo",
      "w.step": "Korak {n} od 3",
      "w.free": "Bez ra\u010Duna i bez kartice \u2013 samo probaj.",
      "w.invited": "Pozivnica aktivna (kod {code}): uz prvu uplatu dobije\u0161 CHF 5 kredita za opremu.",
      "w.spotT": "Gdje peca\u0161?",
      "w.spotB": "Tra\u017Eimo najbli\u017Eu obalu i odmah ra\u010Dunamo s podacima u\u017Eivo odande.",
      "w.fishT": "\u0160ta peca\u0161?",
      "w.fishB": "Prvo ti pokazujemo vremena i monta\u017Ee za tu ribu. Mo\u017Ee\u0161 promijeniti bilo kada.",
      "w.fishAll": "Sve \u0161to grize",
      "w.nameL": "Kako da te zovemo? (opcionalno)",
      "w.namePh": "Ime",
      "w.go": "Poka\u017Ei moje vrijeme grizenja",
      "w.nameWhy": "Samo tvoje ime, da te Bisszyt pozdravi. Ostaje na tvom telefonu.",
      "tour.hi": "Zdravo {name}!",
      "tour.1t": "Ovo je tvoj skor grizenja.",
      "tour.1b": "Od 0 do 100: koliko dobro danas grize na tvom mjestu. Vjetar, pritisak, svjetlo, temperatura vode i lovostaji su ve\u0107 ura\u010Dunati.",
      "tour.2t": "Najbolji sati",
      "tour.2b": "Zeleno zna\u010Di: kreni. Dodirni dan ili sat da vidi\u0161 za\u0161to.",
      "tour.3t": "\u0160ta ide na \u0161tap",
      "tour.3b": "Prava monta\u017Ea za temperaturu vode, vjetar i ribu \u2013 s te\u017Einom, dubinom i tempom. Nema vi\u0161e naga\u0111anja na obali.",
      "tour.4t": "Koliko je duboko ispred tebe",
      "tour.4b": "Profil dubine od obale prema jezeru: vidi\u0161 koliko daleko treba zabaciti do ruba.",
      "tour.5t": "Ulovi iz cijele \u0160vicarske",
      "tour.5b": "U zajednici vidi\u0161 \u0161ta su drugi danas ulovili \u2013 i pokazuje\u0161 svoj ulov.",
      "tour.6t": "Nikad vi\u0161e ne propusti najbolje vrijeme",
      "tour.6b": "Javimo ti se ve\u010De prije dobrog dana i upozorimo na oluju \u2013 s tvojim imenom, bez reklama.",
      "tour.home": "Savjet: u Safariju dodirni Dijeli \u203A \xABDodaj na po\u010Detni zaslon\xBB. Tada se Bisszyt otvara kao aplikacija i mo\u017Ee te podsjetiti na najbolje vrijeme.",
      "tour.next": "Dalje",
      "tour.skip": "Presko\u010Di",
      "tour.done": "Idemo",
      "tour.later": "Kasnije",
      "tour.notif": "Da, podsjeti me",
      "tour.notifFail": "Obavijesti nisu uklju\u010Dene. Na\u0107i \u0107e\u0161 ih u postavkama.",
      "trial.inviteT": "{name}, isprobaj Bisszyt besplatno {n} dana",
      "trial.inviteT0": "Isprobaj Bisszyt besplatno {n} dana",
      "trial.used": "Koristio si Bisszyt {n} dana.",
      "trial.catches": "U dnevniku: {n}.",
      "trial.inviteB": "Danas CHF 0. Zatim od {y} mjese\u010Dno (godi\u0161nja pretplata). Podsjetimo te 2 dana prije kraja; otkazivanje jednim dodirom.",
      "trial.preview": "Jo\u0161 {n} dana sve je otvoreno \u2013 i bez probe.",
      "trial.preview1": "Danas je jo\u0161 sve otvoreno bez probe.",
      "trial.inviteBtn": "Pogledaj besplatnu probu od {n} dana",
      "gate.kickerName": "Gr\xFCezi {name}! Danas na tvom mjestu:",
      "gate.keep": "S besplatnom probom sve ide dalje bez prekida.",
      "pro.terms": "Proba traje {n} dana; ako otka\u017Ee\u0161 prije, ne pla\u0107a\u0161 ni\u0161ta. Pretplata se automatski produ\u017Eava i mo\u017Ee se otkazati bilo kada: u Bisszytu pod Postavke \u203A Bisszyt Pro \u203A Upravljaj pretplatom (ako je kupljena u App Storeu ili na Google Playu, tamo).",
      "push.stormTitleS": "{spot}: upozorenje na oluju",
      "push.stormN": "{name}, pa\u017Enja: {what} oko {hour}:00.",
      "push.dailyTitleS": "Sutra: {spot}",
      "push.dailyN": "{name}, sutra najbolje oko {hour}:00: {species} \u2014 {label} ({score}).",
      "push.testN": "{name}, obavijesti rade \u2713",
      "mail.subject": "Tvoj link za prijavu u Bisszyt",
      "mail.body": "Dodirni dugme za prijavu u Bisszyt. Link vrijedi 15 minuta i samo jednom.",
      "mail.button": "Prijavi se u Bisszyt",
      "mail.ignore": "Nisi to tra\u017Eio? Samo ignori\u0161i ovaj e-mail.",
      "cm.emailLabel": "E-mail",
      "cm.emailSend": "Po\u0161alji link",
      "cm.emailSent": "Link poslan. Otvori e-mail na ovom ure\u0111aju i dodirni dugme.",
      "cm.emailFail": "Slanje nije uspjelo. Poku\u0161aj kasnije.",
      "cm.emailMany": "Previ\u0161e poku\u0161aja. Poku\u0161aj za 15 minuta.",
      "cm.or": "ili",
      "cm.loginOk": "Prijavljen si.",
      "cm.loginBad": "Ovaj link je istekao ili je ve\u0107 kori\u0161ten.",
      "shop.payMixed": "Plati: {w} nov\u010Danik + {c} kartica",
      "adm.st.new": "Nova",
      "adm.st.ordered": "Naru\u010Deno",
      "adm.st.shipped": "Poslano",
      "adm.st.cancelled": "Otkazano",
      "trial.ends": "Tvoja besplatna proba zavr\u0161ava {day}; zatim po\u010Dinje pretplata: {price}. Ako je ne \u017Eeli\u0161, mo\u017Ee\u0161 otkazati danas.",
      "pro.tl.day5B": "Podsjetit \u0107emo te u aplikaciji 2 dana prije kraja",
      "ch.made": "Napravljeno za \u0161vicarska jezera",
      "cm.allCH": "Cijela \u0160vicarska",
      "cm.emptyFeed": "Jo\u0161 nema objava. Podijeli prvi ulov!",
      "cm.like": "Petri Heil",
      "cm.comments": "Komentari",
      "cm.showComments": "Komentari ({n})",
      "cm.loadMore": "U\u010Ditaj jo\u0161",
      "cm.featured": "Istaknuti profil",
      "cm.menu": "Opcije",
      "cm.noComments": "Jo\u0161 nema komentara. Napi\u0161i prvi.",
      "cm.writeComment": "Napi\u0161i komentar\u2026",
      "cm.send": "Po\u0161alji",
      "cm.noPosts": "Jo\u0161 nema objava.",
      "cm.caption": "Opis",
      "cm.captionPh": "Kako si ulovio? Mamac, vrijeme, vrijeme\u2026",
      "cm.length": "Du\u017Eina (cm)",
      "jr.shareCommunity": "Podijeli u zajednici",
      "im.title": "Pozivanje se isplati: ra\u010Dunica",
      "im.friends": "Prijatelji",
      "im.monthlyPlan": "Mjese\u010Dni plan",
      "im.yearlyPlan": "Godi\u0161nji plan",
      "im.sets": "Primjer: 10 prijatelja na mjese\u010Dnom planu donosi {n} drop shot setova po {set} godi\u0161nje.",
      "im.note": "15 % po uplati: {m} na mjese\u010Dnom, {y} na godi\u0161njem planu. Samo kad prijatelj zaista plati.",
      "adm.orders": "Narud\u017Ebe ({n})",
      "adm.none": "Jo\u0161 nema narud\u017Ebi.",
      "shop.walletHas": "U tvom nov\u010Daniku: {v}",
      "shop.payWallet": "Plati iz nov\u010Danika: {v}",
      "shop.ordered": "Narud\u017Eba primljena. Naru\u010Dujemo u Decathlonu i \u0161aljemo na tvoju adresu.",
      "shop.orderFail": "Narud\u017Eba nije uspjela. Provjeri adresu i poku\u0161aj ponovo.",
      "shop.a.name": "Ime i prezime",
      "shop.a.street": "Ulica i broj",
      "shop.a.zip": "Po\u0161tanski broj",
      "shop.a.city": "Mjesto",
      "qc.petri": "Petri Heil, {name}! Poka\u017Ei ovo prijatelju ribolovcu.",
      "qc.petri0": "Petri Heil! Poka\u017Ei ovo prijatelju ribolovcu.",
      "wl.title": "Moj nov\u010Danik",
      "wl.pitch": "Pozovi prijatelje ribolovce: pri svakoj njihovoj uplati 15 % ide u tvoj nov\u010Danik. Koristi\u0161 ga za narud\u017Ebu opreme.",
      "wl.yourCode": "Tvoj kod pozivnice",
      "wl.invite": "Pozovi prijatelja",
      "wl.active": "aktivnih prijatelja",
      "wl.perMonth": "mjese\u010Dno trenutno",
      "wl.pending": "na \u010Dekanju",
      "wl.toOrder": "Jo\u0161 {v} do prve narud\u017Ebe (najmanje CHF 30)",
      "wl.canOrder": "Mo\u017Ee\u0161 naru\u010Diti iz nov\u010Danika",
      "wl.codePh": "Kod pozivnice (ako ima\u0161)",
      "wl.redeem": "Iskoristi",
      "wl.claimed": "Kod dodan, hvala!",
      "wl.rules": "Kredit se dodaje samo na dane kad tvoj prijatelj plati i mo\u017Ee se koristiti nakon 14 dana. Vra\u0107ena uplata poni\u0161tava kredit. Stanje se ne ispla\u0107uje u novcu, koristi se za opremu. Zara\u0111uje\u0161 samo od ljudi koje si direktno pozvao.",
      "wl.shareText": "{name} te poziva u Bisszyt: najbolje vrijeme za ribolov prema jezeru, vjetru i temperaturi vode. Moj kod: {code}",
      "wl.st.none": "nije po\u010Delo",
      "wl.st.trial": "na probi",
      "wl.st.active": "aktivan",
      "wl.st.past_due": "uplata na \u010Dekanju",
      "wl.st.canceled": "prestao",
      "wl.e.code": "Neispravan kod.",
      "wl.e.already": "Ve\u0107 ima\u0161 kod pozivnice.",
      "wl.e.too_late": "Kod se mo\u017Ee dodati samo u prvih 7 dana nakon registracije.",
      "wl.e.already_paying": "Nakon pretplate kod se ne mo\u017Ee dodati.",
      "wl.e.unknown": "Ovaj kod nije prona\u0111en.",
      "wl.e.self": "Ne mo\u017Ee\u0161 koristiti svoj kod.",
      "pro.tl.today": "Danas",
      "pro.tl.todayB": "Sve otvoreno, CHF 0",
      "pro.tl.day5": "Dan 5",
      "pro.tl.day7": "Dan 7",
      "pro.tl.day7B": "Pretplata po\u010Dinje: {v}; otka\u017Ei kad god \u017Eeli\u0161",
      "pro.manage": "Upravljaj pretplatom",
      "pro.fail": "Ne\u0161to nije uspjelo. Poku\u0161aj ponovo.",
      "gate.kicker": "Gr\xFCezi! Danas na tvom mjestu:",
      "gate.window": "Najbolje vrijeme {w}",
      "gate.noWindow": "Danas nema jasno dobrog prozora",
      "gate.score": "Ocjena dana {n}/100",
      "shop.title": "Setovi opreme",
      "shop.intro": "Sve \u0161to metoda tra\u017Ei, na jednoj listi. Proizvodi se za tebe naru\u010Duju u Decathlonu \u0160vicarska i \u0161alju na tvoju adresu.",
      "shop.setFor": "Set za {tech}",
      "shop.partsOnly": "Samo pribor",
      "shop.complete": "Sa \u0161tapom + ma\u0161inicom",
      "shop.view": "Pogledaj u Decathlonu",
      "shop.add": "Dodaj u korpu",
      "shop.added": "Dodano u korpu",
      "shop.cart": "Korpa",
      "shop.clear": "Isprazni",
      "shop.total": "Ukupno",
      "shop.left": "Jo\u0161 {v} do narud\u017Ebe (najmanje CHF 30)",
      "shop.ready": "Spremno za narud\u017Ebu",
      "shop.order": "Naru\u010Di",
      "shop.soon": "Narud\u017Eba, nov\u010Danik i pla\u0107anje otvaraju se s izlaskom na App Store / Google Play.",
      "shop.note": "Cijene s decathlon.ch na dan {date}, mogu se promijeniti; vrijedi cijena u trenutku narud\u017Ebe. Slike su crte\u017Ei vrste artikla, ne fotografije proizvoda.",
      "shop.patent": "Umjetni mamci na mnogim jezerima tra\u017Ee dozvolu; provjeri pravila jezera.",
      "shop.openSet": "Set za ovu metodu: {v}",
      "shop.myRods": "Moji \u0161tapovi",
      "gk.rod": "\u0160tap: zabacuje mamac i prenosi zagriz",
      "gk.reel": "Ma\u0161inica: dr\u017Ei najlon i izvla\u010Di ribu",
      "gk.braid": "Pletenica: ne raste\u017Ee se, zagriz dolazi direktno",
      "gk.fluoro": "Fluorokarbon predvez: gotovo nevidljiv u vodi",
      "gk.dsweight": "Drop shot olovo: dr\u017Ei monta\u017Eu na dnu",
      "gk.hook": "Udice: za drop shot i wacky",
      "gk.softbait": "Silikonski mamac: imitira malu ribu",
      "gk.jighead": "Jig glava: te\u017Eina i udica u jednom",
      "gk.leader": "\u010Celi\u010Dni predvez: obavezan protiv \u0161tukinih zuba",
      "gk.shadset": "Gotovo montirani silikonci",
      "set.privacy": "Privatnost",
      "cm.joinHint": "Jedan dodir za prijavu i dijeljenje ulova",
      "cm.post": "Podijeli ulov",
      "cm.latest": "Najnoviji ulovi zajednice",
      "cm.ctaLive": "Podijeli fotografiju ulova i po \u017Eelji mjesto, da ga vide drugi ribolovci.",
      "cm.delete": "Obri\u0161i",
      "cm.report": "Prijavi",
      "cm.reported": "Prijavljeno, hvala.",
      "cm.posted": "Podijeljeno!",
      "cm.signinT": "Prijava",
      "cm.signinB": "Prijavi se da podijeli\u0161 ulov. \u010Cuvamo samo ime i e-mail; broj i mjesto su neobavezni.",
      "cm.signinFail": "Prijava nije uspjela. Poku\u0161aj ponovo.",
      "cm.signinPrivacy": "Ra\u010Dun i sve objave mo\u017Ee\u0161 obrisati bilo kada u Postavke > Profil.",
      "cm.needPhoto": "Odaberi fotografiju.",
      "cm.postFail": "Dijeljenje nije uspjelo. Provjeri vezu i poku\u0161aj ponovo.",
      "cm.pickPhoto": "Odaberi fotografiju",
      "cm.species": "Riba",
      "cm.date": "Datum",
      "cm.place": "Mjesto",
      "cm.placeNote": "Ta\u010Dna lokacija se ne \u010Duva, samo naziv mjesta koji upi\u0161e\u0161. Podaci o lokaciji u fotografiji bri\u0161u se prije slanja.",
      "cm.sending": "\u0160alje se\u2026",
      "cm.publish": "Podijeli",
      "pf.account": "Prijavljen: {email}",
      "pf.signout": "Odjava",
      "pf.delAccount": "Obri\u0161i ra\u010Dun",
      "pf.delConfirm": "Siguran? Dodirni ponovo: ra\u010Dun i sve objave bit \u0107e obrisani",
      "pf.syncFail": "Profil nije sa\u010Duvan na ra\u010Dunu.",
      "pro.row": "Bisszyt Pro",
      "pro.title": "Bisszyt Pro",
      "pro.titleName": "{name}, korak ispred na svakom izlasku",
      "pro.sub": "Isprobaj {n} dana besplatno, zatim nastavi godi\u0161nje ili mjese\u010Dno.",
      "pro.yearly": "Godi\u0161nje",
      "pro.monthly": "Mjese\u010Dno",
      "pro.year": "godina",
      "pro.month": "mjesec",
      "pro.perMonth": "samo {v} mjese\u010Dno",
      "pro.vsMonthly": "{v} godi\u0161nje uz mjese\u010Dni plan",
      "pro.flex": "Otka\u017Ei bilo koji mjesec",
      "pro.value": "{m} mjese\u010Dno: manje od jedne kutije silikonskih mamaca u Decathlonu ({p}). Zauzvrat, cijelu godinu svaki dan pravo vrijeme i prava monta\u017Ea.",
      "pro.f.ch": "Cijela \u0160vicarska: slu\u017Ebena pravila 36 jezera, lovostaji, najmanje mjere",
      "pro.f.days": "Prognoza za 10 dana: vjetar, udari, ki\u0161a, tlak iz sata u sat",
      "pro.f.water": "Temperatura vode i karta dubina za 22 jezera",
      "pro.f.best": "Svaki dan najbolja vremena i analiza ciljne ribe",
      "pro.f.tackle": "Oprema prema uslovima: 15 metoda, te\u017Eina, boja, vo\u0111enje",
      "pro.f.map": "Tvoje mjesto na karti, ta\u010Dke na obali i ruta",
      "pro.f.log": "Dnevnik ulova i prognoza koja u\u010Di iz tvojih ulova",
      "pro.f.community": "Zajednica: ulovi i mjesta drugih ribolovaca",
      "pro.f.noads": "Neograni\u010Deno kori\u0161tenje, bez reklama",
      "pro.cta": "Po\u010Dni {n} dana besplatno",
      "pro.soon": "Pretplata po\u010Dinje s izlaskom na App Store i Google Play. Do tada je sve besplatno otvoreno.",
      "pf.createT": "Napravi profil",
      "pf.createB": "Dovoljno je ime: aplikacija ti se obra\u0107a imenom. Fotografija, broj i omiljeno mjesto samo ako \u017Eeli\u0161.",
      "pf.create": "Napravi",
      "pf.edit": "Uredi",
      "pf.phonePublic": "vidljivo drugim ribolovcima",
      "pf.phoneHidden": "skriveno",
      "pf.needName": "Upi\u0161i svoje ime.",
      "pf.badEmail": "E-mail adresa izgleda neispravno.",
      "pf.badPhone": "Broj telefona izgleda neispravno.",
      "pf.badPhoto": "Fotografija se ne mo\u017Ee pro\u010Ditati.",
      "pf.photo": "Fotografija",
      "pf.photoRemove": "Ukloni",
      "pf.name": "Ime",
      "pf.email": "E-mail",
      "pf.phone": "Telefon",
      "pf.optional": "neobavezno",
      "pf.showPhone": "Poka\u017Ei moj broj drugim ribolovcima (za zajedni\u010Dki ribolov)",
      "pf.spot": "Omiljeno mjesto",
      "pf.useSpot": "Trenutno mjesto",
      "pf.local": "Profil se zasad \u010Duva samo na ovom ure\u0111aju. Kad do\u0111u ra\u010Duni, mo\u0107i \u0107e\u0161 ga prenijeti.",
      "pf.save": "Sa\u010Duvaj",
      "pf.cancel": "Odustani",
      "pf.delete": "Obri\u0161i profil",
      "pf.askT": "Da se upoznamo?",
      "pf.askB": "Koristi\u0161 Bisszyt ve\u0107 nekoliko dana. S tvojim imenom aplikacija ti se obra\u0107a li\u010Dno. Traje 10 sekundi, ostalo je neobavezno.",
      "pf.later": "Ne sada",
      "gr.m": "Dobro jutro, {name}",
      "gr.d": "Dobar dan, {name}",
      "gr.e": "Dobro ve\u010De, {name}",
      "gr.n": "Laku no\u0107, {name}",
      "share.cta": "Po\u0161alji prijatelju ribolovcu",
      "share.text": "S ovom aplikacijom vidim najbolje vrijeme za ribolov prema jezeru, vjetru i temperaturi vode. Pogledaj:",
      "share.textName": "{name} ti preporu\u010Duje Bisszyt: najbolje vrijeme prema jezeru, vjetru i temperaturi vode, i prava monta\u017Ea.",
      "share.copied": "Link kopiran",
      "cm.tab": "Zajednica",
      "cm.dev": "Developer aplikacije",
      "cm.spot": "Omiljeno mjesto",
      "cm.posts": "Objave: {n}",
      "cm.verified": "Verificiran ra\u010Dun",
      "cm.ctaT": "Poka\u017Ei i svoj ulov ovdje",
      "cm.ctaB": "Uskoro \u0107e svako mo\u0107i otvoriti profil: podijeliti ulov s fotografijom, po \u017Eelji pokazati omiljeno mjesto i loviti zajedno s drugim ribolovcima. Upi\u0161i ve\u0107 sada svoje ulove.",
      "cm.ctaBtn": "Upi\u0161i ulov",
      "tk.noneGood": "Nijedna metoda zaista ne odgovara ovom satu i mjestu; ispod je najmanje lo\u0161a opcija.",
      "tk.weak": "Trenutno slabo ({n})",
      "tk.fit": "Uklapanje {n}",
      "tk.freeArtificial": "Bez dozvole (slobodni ribolov) mnoga jezera dozvoljavaju samo prirodni mamac (npr. Bodensee, Walensee, Z\xFCrichsee). Umjetni mamci poput jiga, drop shota ili vrtilice obi\u010Dno tra\u017Ee dozvolu; provjeri pravila jezera.",
      "tk.freeNatural": "Prirodni mamac: vrsta koju slobodni ribolov bez dozvole dopu\u0161ta na mnogim jezerima (npr. Bodensee, Walensee, Z\xFCrichsee); detalji se razlikuju po jezeru.",
      "tk.lakeGear": "{lake}: slu\u017Ebena pravila opreme",
      "adv.c.worm": "Svje\u017Ea glista ili crvi\u0107i",
      "adv.c.deadbait": "Male ribe iz istog jezera (provjeri pravila)",
      "adv.s.still": "Neka miruje, povremeno vrlo lagano pomjeri"
    };
  }
});

// ../src/i18n/core.ts
function translate(lang, k, v) {
  const s = DICTS[lang]?.[k] ?? en[k] ?? tr[k] ?? k;
  return v ? s.replace(/\{(\w+)\}/g, (_, n) => v[n] != null ? String(v[n]) : `{${n}}`) : s;
}
var DICTS;
var init_core = __esm({
  "../src/i18n/core.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_tr();
    init_de();
    init_en();
    init_it();
    init_fr();
    init_pt();
    init_sq();
    init_es();
    init_sh();
    DICTS = { tr, de, en, it, fr, pt, sq, es, sh };
    __name(translate, "translate");
  }
});

// lib/push.ts
async function verifyGithubOidc(token, repo, jwksUrl = GH_ISS + "/.well-known/jwks") {
  const p = token.split(".");
  if (p.length !== 3)
    return false;
  const dec = /* @__PURE__ */ __name((x) => JSON.parse(new TextDecoder().decode(unb64u(x))), "dec");
  const head = dec(p[0]);
  if (head.alg !== "RS256")
    return false;
  if (!ghKeys || ghKeys.url !== jwksUrl || Date.now() - ghKeys.at > 36e5) {
    const r = await fetch(jwksUrl);
    if (!r.ok)
      return false;
    ghKeys = { at: Date.now(), url: jwksUrl, keys: (await r.json()).keys };
  }
  const jwk = ghKeys.keys.find((k) => k.kid === head.kid);
  if (!jwk)
    return false;
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`)))
    return false;
  const c = dec(p[1]);
  const t = Date.now() / 1e3;
  return c.iss === GH_ISS && c.aud === PUSH_AUD && c.repository === repo && c.ref === "refs/heads/main" && typeof c.job_workflow_ref === "string" && c.job_workflow_ref.startsWith(`${repo}/.github/workflows/push.yml@`) && typeof c.exp === "number" && c.exp > t && (typeof c.nbf !== "number" || c.nbf <= t + 60);
}
async function cronAllowed(req, env) {
  if (env.PUSH_CRON_SECRET && req.headers.get("x-cron-secret") === env.PUSH_CRON_SECRET)
    return true;
  const a = req.headers.get("authorization");
  return !!a?.startsWith("Bearer ") && verifyGithubOidc(a.slice(7), env.PUSH_REPO || "suathuman/au-fish-intelligence", env.GH_JWKS_URL).catch(() => false);
}
async function ensurePushSchema(DB) {
  if (ready)
    return;
  await DB.batch(SCHEMA.map((q) => DB.prepare(q)));
  for (const q of MIGRATIONS)
    await DB.prepare(q).run().catch(() => void 0);
  ready = true;
}
async function vapid(DB) {
  const row = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  if (row)
    return JSON.parse(row.v);
  const v = await newVapid();
  await DB.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(v)).run();
  const again = await DB.prepare("SELECT v FROM kv WHERE k = 'vapid'").first();
  return JSON.parse(again.v);
}
async function deliver(DB, v, subject, r, payload) {
  const s = await sendPush(r, payload, v, subject).catch(() => 0);
  if (s === 404 || s === 410)
    await DB.prepare("DELETE FROM push_subs WHERE id = ?").bind(r.id).run();
  return s >= 200 && s < 300;
}
async function push(req, env, path) {
  if (!env.DB)
    return err(503, "notifications not available on this host yet");
  const DB = env.DB;
  await ensurePushSchema(DB);
  const v = await vapid(DB);
  const subject = env.PUSH_SUBJECT || "mailto:humansuat@gmail.com";
  const m = req.method;
  if (path[1] === "run")
    return run(req, env, DB, v, subject);
  if (m === "GET")
    return J({ publicKey: v.publicKey });
  const body = await req.json().catch(() => ({}));
  if (m === "DELETE") {
    if (okEndpoint(body.endpoint))
      await DB.prepare("DELETE FROM push_subs WHERE id = ?").bind(await pushId(body.endpoint)).run();
    return J({ ok: true });
  }
  if (m !== "POST")
    return err(405, "method");
  const s = body.subscription;
  if (!s || !okEndpoint(s.endpoint) || !s.keys?.p256dh || !s.keys.auth)
    return err(400, "subscription missing");
  const id = await pushId(s.endpoint);
  const p = body.prefs;
  if (p) {
    const lang = LANGS.includes(String(p.lang)) ? String(p.lang) : "de";
    await DB.prepare(`INSERT INTO push_subs (id, endpoint, p256dh, auth, lang, name, spot, lat, lng, storm, daily, created, social) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, name = excluded.name, spot = excluded.spot, lat = excluded.lat, lng = excluded.lng, storm = excluded.storm, daily = excluded.daily, social = excluded.social`).bind(
      id,
      s.endpoint,
      clean(s.keys.p256dh, 200),
      clean(s.keys.auth, 100),
      lang,
      clean(p.name, 40) || null,
      clean(p.spot, 80) || null,
      num2(p.lat, 45.7, 47.9),
      num2(p.lng, 5.9, 10.6),
      p.storm === false ? 0 : 1,
      p.daily === false ? 0 : 1,
      Date.now(),
      p.social === false ? 0 : 1
    ).run();
  }
  if (new URL(req.url).searchParams.get("test")) {
    const r = await DB.prepare("SELECT * FROM push_subs WHERE id = ?").bind(id).first();
    if (!r)
      return err(404, "not subscribed");
    const ok = await deliver(DB, v, subject, r, { title: "Bisszyt", body: greet(r, "push.testN", "push.test", {}), tag: "test" });
    return J({ ok });
  }
  return J({ ok: true });
}
async function socialDigest(DB, v, subject, now2, local) {
  if (local.hour < 9 || local.hour > 20)
    return 0;
  const hasUsers = await DB.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").first();
  if (!hasUsers)
    return 0;
  const subs = (await DB.prepare(`SELECT s.*, u.name AS u_name, u.seen_activity FROM push_subs s JOIN users u ON u.id = s.user_id
    WHERE s.user_id IS NOT NULL AND s.social = 1 AND (s.last_social IS NULL OR s.last_social < ?) AND (s.social_day IS NULL OR s.social_day != ? OR s.social_n < 2)`).bind(now2 - 5 * 36e5, local.date).all()).results;
  let sent = 0;
  for (const r of subs) {
    const since = Math.max(r.last_social ?? 0, r.seen_activity ?? 0, now2 - 2 * 864e5);
    const uid = r.user_id;
    const c = await DB.prepare(`SELECT
        (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1 AND l.created > ?2) AS likes,
        (SELECT COUNT(*) FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0 AND c.created > ?2) AS comments,
        (SELECT COUNT(*) FROM comments c JOIN comments m ON m.id = c.parent_id WHERE m.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0 AND c.created > ?2) AS replies,
        (SELECT COUNT(*) FROM follows f WHERE f.followee = ?1 AND f.created > ?2) AS follows,
        (SELECT COUNT(*) FROM posts p WHERE p.hidden = 0 AND p.created > ?2 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1)) AS posts,
        (SELECT u.name FROM posts p JOIN users u ON u.id = p.user_id WHERE p.hidden = 0 AND p.created > ?2 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1) ORDER BY p.created DESC LIMIT 1) AS poster`).bind(uid, since).first();
    if (!c)
      continue;
    const lang = L(r);
    const parts = [];
    if (c.likes)
      parts.push(translate(lang, "push.s.likes", { n: c.likes }));
    if (c.comments + c.replies)
      parts.push(translate(lang, "push.s.comments", { n: c.comments + c.replies }));
    if (c.follows)
      parts.push(translate(lang, "push.s.follows", { n: c.follows }));
    if (c.posts && c.poster)
      parts.push(c.posts === 1 ? translate(lang, "push.s.post1", { name: c.poster.split(" ")[0] ?? c.poster }) : translate(lang, "push.s.posts", { n: c.posts }));
    if (!parts.length)
      continue;
    if (await deliver(DB, v, subject, r, { title: translate(lang, "push.s.title"), body: parts.join(" \xB7 "), tag: "social", url: "/?open=community" })) {
      await DB.prepare("UPDATE push_subs SET last_social = ?, social_n = CASE WHEN social_day = ? THEN social_n + 1 ELSE 1 END, social_day = ? WHERE id = ?").bind(now2, local.date, local.date, r.id).run();
      sent++;
    }
  }
  return sent;
}
async function run(req, env, DB, v, subject) {
  if (!await cronAllowed(req, env))
    return err(401, "no");
  const subs = (await DB.prepare("SELECT * FROM push_subs WHERE storm = 1 OR daily = 1").all()).results;
  const now2 = Date.now();
  const local = zurichParts(now2);
  const force = new URL(req.url).searchParams.get("force") === "daily";
  const evening = force || local.hour === 19;
  const tomorrow = zurichParts(now2 + 864e5).date;
  const groups = /* @__PURE__ */ new Map();
  for (const r of subs) {
    const lat = r.lat ?? 47.2476, lng = r.lng ?? 8.6464;
    const k = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    groups.set(k, [...groups.get(k) ?? [], r]);
  }
  let sent = 0, failed = 0;
  for (const [k, rows] of groups) {
    const [lat, lng] = k.split(",").map(Number);
    let f;
    try {
      const res = await fetch(buildForecastUrl(lat, lng, 3));
      if (!res.ok) {
        failed++;
        continue;
      }
      f = parseForecast(await res.json());
    } catch {
      failed++;
      continue;
    }
    const next = f.hours.filter((h) => h.t >= now2 && h.t < now2 + 12 * 36e5);
    const danger = next.find((h) => isThunder(h.weatherCode) || (h.windGust ?? 0) >= 55);
    let best = null;
    if (evening) {
      const sun = sunTimes(now2 + 864e5, lat, lng);
      f.hours.forEach((h, i) => {
        if (zurichParts(h.t).date !== tomorrow)
          return;
        for (const sp of SP) {
          const s = scoreHour(sp, { hour: h, prevPressure3h: f.hours[i - 3]?.pressure ?? null, prevPressure24h: f.hours[i - 24]?.pressure ?? null, sunrise: sun.sunrise, sunset: sun.sunset, waterTemp: null, waterTrendPerDay: null });
          if (!s.blocked && (!best || s.score > best.score))
            best = { t: h.t, score: s.score, sp };
        }
      });
    }
    for (const r of rows) {
      const spot = r.spot || "Au";
      if (danger && r.storm && (!r.last_storm || now2 - r.last_storm > 6 * 36e5)) {
        const what = isThunder(danger.weatherCode) ? translate(L(r), "push.thunder") : translate(L(r), "push.gust", { v: danger.windGust?.toFixed(0) ?? "" });
        const hour = String(zurichParts(danger.t).hour).padStart(2, "0");
        if (await deliver(DB, v, subject, r, { title: translate(L(r), "push.stormTitleS", { spot }), body: greet(r, "push.stormN", "push.storm", { what, hour }), tag: "storm" })) {
          await DB.prepare("UPDATE push_subs SET last_storm = ? WHERE id = ?").bind(now2, r.id).run();
          sent++;
        }
      }
      const b = best;
      if (b && r.daily && (force || r.last_daily !== local.date)) {
        const s = b.score;
        const label = translate(L(r), s >= 80 ? "score.veryGood" : s >= 70 ? "score.good" : s >= 55 ? "score.ok" : "score.weak");
        const hour = String(zurichParts(b.t).hour).padStart(2, "0");
        if (await deliver(DB, v, subject, r, { title: translate(L(r), "push.dailyTitleS", { spot }), body: greet(r, "push.dailyN", "push.daily", { hour, species: translate(L(r), SPKEY[b.sp]), label, score: s }), tag: "daily" })) {
          await DB.prepare("UPDATE push_subs SET last_daily = ? WHERE id = ?").bind(local.date, r.id).run();
          sent++;
        }
      }
    }
  }
  const social = await socialDigest(DB, v, subject, now2, local);
  return J({ subs: subs.length, cells: groups.size, failed, sent, social });
}
var GH_ISS, PUSH_AUD, ghKeys, SCHEMA, MIGRATIONS, ready, LANGS, SP, SPKEY, pushId, okEndpoint, num2, L, greet;
var init_push = __esm({
  "lib/push.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_community();
    init_webpush();
    init_openmeteo();
    init_engine();
    init_sun();
    init_time();
    init_core();
    GH_ISS = "https://token.actions.githubusercontent.com";
    PUSH_AUD = "bisszyt-push";
    ghKeys = null;
    __name(verifyGithubOidc, "verifyGithubOidc");
    __name(cronAllowed, "cronAllowed");
    SCHEMA = [
      "CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS push_subs (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, lang TEXT, name TEXT, spot TEXT, lat REAL, lng REAL, storm INTEGER NOT NULL DEFAULT 1, daily INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, last_storm INTEGER, last_daily TEXT)"
    ];
    MIGRATIONS = ["ALTER TABLE push_subs ADD COLUMN user_id TEXT", "ALTER TABLE push_subs ADD COLUMN social INTEGER NOT NULL DEFAULT 1", "ALTER TABLE push_subs ADD COLUMN last_social INTEGER", "ALTER TABLE push_subs ADD COLUMN social_day TEXT", "ALTER TABLE push_subs ADD COLUMN social_n INTEGER NOT NULL DEFAULT 0"];
    ready = false;
    __name(ensurePushSchema, "ensurePushSchema");
    LANGS = ["tr", "de", "en", "fr", "it", "es", "pt", "sq", "sh"];
    SP = ["egli", "zander", "hecht"];
    SPKEY = { egli: "sp.Egli", zander: "sp.Zander", hecht: "sp.Hecht" };
    __name(vapid, "vapid");
    pushId = /* @__PURE__ */ __name(async (endpoint) => b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint))).slice(0, 32), "pushId");
    okEndpoint = /* @__PURE__ */ __name((e) => {
      try {
        const u = new URL(String(e));
        return (u.protocol === "https:" || u.protocol === "http:" && u.hostname === "127.0.0.1") && String(e).length < 1e3;
      } catch {
        return false;
      }
    }, "okEndpoint");
    num2 = /* @__PURE__ */ __name((v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null, "num");
    L = /* @__PURE__ */ __name((r) => LANGS.includes(r.lang ?? "") ? r.lang : "de", "L");
    greet = /* @__PURE__ */ __name((r, withName, plain, p) => translate(L(r), r.name ? withName : plain, { ...p, name: r.name ?? "" }), "greet");
    __name(deliver, "deliver");
    __name(push, "push");
    __name(socialDigest, "socialDigest");
    __name(run, "run");
  }
});

// lib/community.ts
function d1Media(db) {
  let ready2 = false;
  const init = /* @__PURE__ */ __name(async () => {
    if (!ready2) {
      await db.prepare("CREATE TABLE IF NOT EXISTS media (k TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL)").run();
      ready2 = true;
    }
  }, "init");
  return {
    async put(k, v, o) {
      if (v.byteLength > D1_MEDIA_MAX)
        throw new Error("photo too large");
      await init();
      await db.prepare("INSERT OR REPLACE INTO media (k, type, data, created) VALUES (?, ?, ?, ?)").bind(k, o?.httpMetadata?.contentType ?? "image/jpeg", v, Date.now()).run();
    },
    async get(k) {
      await init();
      const r = await db.prepare("SELECT type, data FROM media WHERE k = ?").bind(k).first();
      if (!r)
        return null;
      const bytes = r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : Uint8Array.from(r.data);
      return { body: new Response(bytes).body, httpMetadata: { contentType: r.type } };
    },
    async delete(k) {
      await init();
      const ks = Array.isArray(k) ? k : [k];
      for (const x of ks)
        await db.prepare("DELETE FROM media WHERE k = ?").bind(x).run();
    }
  };
}
async function googleKeys(url) {
  if (jwksCache && now() - jwksCache.at < 36e5)
    return jwksCache.keys;
  const r = await fetch(url);
  if (!r.ok)
    throw new Error("jwks " + r.status);
  const j = await r.json();
  jwksCache = { at: now(), keys: j.keys };
  return j.keys;
}
async function verifyGoogle(token, clientId, jwksUrl = "https://www.googleapis.com/oauth2/v3/certs") {
  const parts = token.split(".");
  if (parts.length !== 3)
    throw new Error("bad token");
  const head = JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));
  if (head.alg !== "RS256")
    throw new Error("bad alg");
  const jwk = (await googleKeys(jwksUrl)).find((k) => k.kid === head.kid);
  if (!jwk)
    throw new Error("unknown key");
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, fromB64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok)
    throw new Error("bad signature");
  const c = JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
  if (c.iss !== "accounts.google.com" && c.iss !== "https://accounts.google.com")
    throw new Error("bad issuer");
  if (c.aud !== clientId)
    throw new Error("bad audience");
  if (!c.exp || c.exp * 1e3 < now())
    throw new Error("expired");
  if (!c.sub)
    throw new Error("no subject");
  return c;
}
function tokenFrom(req) {
  const a = req.headers.get("authorization");
  if (a?.startsWith("Bearer "))
    return a.slice(7);
  const m = /(?:^|;\s*)af_s=([A-Za-z0-9_-]+)/.exec(req.headers.get("cookie") ?? "");
  return m ? m[1] : null;
}
async function currentUser(env, req) {
  const tok = tokenFrom(req);
  if (!tok || !env.DB)
    return null;
  const s = await env.DB.prepare("SELECT user_id, expires FROM sessions WHERE token_hash = ?").bind(await sha(tok)).first();
  if (!s || s.expires < now())
    return null;
  return env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(s.user_id).first();
}
async function startSession(DB, u) {
  const tok = rid(32);
  await DB.prepare("INSERT INTO sessions (token_hash, user_id, created, expires) VALUES (?, ?, ?, ?)").bind(await sha(tok), u.id, now(), now() + SESSION_DAYS * 864e5).run();
  return J({ user: publicUser(u, true), token: tok }, 200, { "set-cookie": cookie(tok, SESSION_DAYS * 86400) });
}
async function readImage(f, max = MAX_IMG) {
  if (!f || typeof f === "string")
    return "photo missing";
  const file = f;
  if (!IMG_TYPES.includes(file.type))
    return "photo type";
  if (file.size > max)
    return "photo too large";
  const buf = await file.arrayBuffer();
  const b = new Uint8Array(buf.slice(0, 12));
  const jpg = b[0] === 255 && b[1] === 216, png = b[0] === 137 && b[1] === 80, webp = b[8] === 87 && b[9] === 69;
  if (!jpg && !png && !webp)
    return "photo content";
  return { buf, type: file.type };
}
async function community(req, env, path) {
  const [area, a1, a2] = path;
  const mail = !!(env.RESEND_API_KEY && env.MAIL_FROM);
  const store2 = env.MEDIA ?? (env.MEDIA_DB ? d1Media(env.MEDIA_DB) : void 0);
  const enabled = !!(env.DB && store2 && (env.GOOGLE_CLIENT_ID || mail));
  const billingOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_YEARLY && env.STRIPE_PRICE_MONTHLY);
  if (area === "auth" && a1 === "config") {
    const featured = enabled ? !!await env.DB.prepare("SELECT 1 FROM posts WHERE id = 'su-1' AND hidden = 0").first().catch(() => null) : false;
    return J({ enabled, google: enabled ? env.GOOGLE_CLIENT_ID ?? null : null, email: enabled && mail, billing: enabled && billingOn, paywall: enabled && billingOn && env.PAYWALL === "on", featured, support: env.SUPPORT_EMAIL ?? null });
  }
  if (!enabled)
    return err(503, "community not enabled on this host yet");
  const DB = env.DB, MEDIA = store2;
  const imgMax = env.MEDIA ? MAX_IMG : D1_MEDIA_MAX;
  if (!schemaReady) {
    await DB.batch(SCHEMA2.split(";").map((q) => q.trim()).filter(Boolean).map((q) => DB.prepare(q)));
    for (const q of MIGRATIONS2)
      await DB.prepare(q).run().catch(() => void 0);
    await ensurePushSchema(DB);
    schemaReady = true;
  }
  const m = req.method;
  if (["wallet", "referral", "billing", "orders"].includes(area ?? "") || area === "admin" && a1 !== "import-featured")
    return billing(req, env, path);
  if (area === "auth" && a1 === "google" && m === "POST") {
    if (!env.GOOGLE_CLIENT_ID)
      return err(404, "google sign-in off");
    const body = await req.json().catch(() => ({}));
    let c;
    try {
      c = await verifyGoogle(String(body.credential ?? ""), env.GOOGLE_CLIENT_ID, env.JWKS_URL);
    } catch {
      return err(401, "sign-in failed");
    }
    let u = await DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(c.sub).first();
    const email = c.email_verified ? c.email ?? null : null;
    if (!u && email) {
      const byMail = await DB.prepare("SELECT * FROM users WHERE lower(email) = ? AND google_sub IS NULL ORDER BY created LIMIT 1").bind(email.toLowerCase()).first();
      if (byMail) {
        await DB.prepare("UPDATE users SET google_sub = ? WHERE id = ?").bind(c.sub, byMail.id).run();
        u = { ...byMail, google_sub: c.sub };
      }
    }
    if (!u) {
      const id = rid(9);
      await DB.prepare("INSERT INTO users (id, google_sub, email, name, show_phone, verified, created) VALUES (?, ?, ?, ?, 0, 0, ?)").bind(id, c.sub, email, clean(c.name, 60) || "Angler", now()).run();
      u = await DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
    }
    const admin = isAdmin(env, { ...u, email });
    if (admin !== !!u.verified || email && email !== u.email) {
      await DB.prepare("UPDATE users SET verified = ?, email = ? WHERE id = ?").bind(admin ? 1 : 0, email ?? u.email, u.id).run();
      u = { ...u, verified: admin ? 1 : 0, email: email ?? u.email };
    }
    return startSession(DB, u);
  }
  if (area === "auth" && a1 === "email" && !a2 && m === "POST") {
    if (!mail)
      return err(404, "email sign-in off");
    const body = await req.json().catch(() => ({}));
    const email = clean(body.email, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      return err(400, "bad email");
    const ip = (req.headers.get("cf-connecting-ip") ?? "").slice(0, 64);
    const since = now() - 15 * 6e4;
    const byMail = await DB.prepare("SELECT COUNT(*) AS n FROM email_tokens WHERE email = ? AND created > ?").bind(email, since).first();
    const byIp = ip ? await DB.prepare("SELECT COUNT(*) AS n FROM email_tokens WHERE ip = ? AND created > ?").bind(ip, now() - 36e5).first() : { n: 0 };
    if ((byMail?.n ?? 0) >= 3 || (byIp?.n ?? 0) >= 10)
      return err(429, "too many");
    const tok = rid(32);
    await DB.prepare("INSERT INTO email_tokens (hash, email, name, ip, created, expires) VALUES (?, ?, ?, ?, ?, ?)").bind(await sha(tok), email, clean(body.name, 60) || null, ip || null, now(), now() + 15 * 6e4).run();
    await DB.prepare("DELETE FROM email_tokens WHERE expires < ?").bind(now() - 864e5).run();
    const L2 = ["tr", "de", "en", "fr", "it", "es", "pt", "sq", "sh"].includes(String(body.lang)) ? body.lang : "de";
    const link = `${(env.APP_URL || new URL(req.url).origin).replace(/\/$/, "")}/?login=${tok}`;
    const r = await fetch(env.RESEND_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [email],
        subject: translate(L2, "mail.subject"),
        text: `${translate(L2, "mail.body")}

${link}

${translate(L2, "mail.ignore")}`,
        html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#05182b"><p><b>Bisszyt</b></p><p>${translate(L2, "mail.body")}</p><p><a href="${link}" style="display:inline-block;background:#0b5fd7;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">${translate(L2, "mail.button")}</a></p><p style="color:#5b6b7b;font-size:13px">${translate(L2, "mail.ignore")}</p></div>`
      })
    }).catch(() => null);
    if (!r || !r.ok)
      return err(502, "mail failed");
    return J({ ok: true });
  }
  if (area === "auth" && a1 === "email" && a2 === "verify" && m === "POST") {
    const body = await req.json().catch(() => ({}));
    const t = await DB.prepare("UPDATE email_tokens SET used = 1 WHERE hash = ? AND used = 0 AND expires > ? RETURNING email, name").bind(await sha(String(body.token ?? "")), now()).first();
    if (!t)
      return err(401, "link invalid or expired");
    let u = await DB.prepare("SELECT * FROM users WHERE lower(email) = ? ORDER BY created LIMIT 1").bind(t.email).first();
    if (!u) {
      const id = rid(9);
      const nm = t.name || t.email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60) || "Angler";
      await DB.prepare("INSERT INTO users (id, google_sub, email, name, show_phone, verified, created) VALUES (?, NULL, ?, ?, 0, 0, ?)").bind(id, t.email, nm, now()).run();
      u = await DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
    }
    const admin = isAdmin(env, u);
    if (admin !== !!u.verified) {
      await DB.prepare("UPDATE users SET verified = ? WHERE id = ?").bind(admin ? 1 : 0, u.id).run();
      u = { ...u, verified: admin ? 1 : 0 };
    }
    return startSession(DB, u);
  }
  if (area === "auth" && a1 === "logout" && m === "POST") {
    const tok = tokenFrom(req);
    if (tok)
      await DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha(tok)).run();
    return J({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  }
  if (area === "media" && m === "GET") {
    const key = path.slice(1).join("/");
    if (!/^(p|a)\/[A-Za-z0-9_-]+\.(jpg|webp|png)$/.test(key))
      return err(404, "not found");
    const o = await MEDIA.get(key);
    if (!o)
      return err(404, "not found");
    return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType ?? "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  }
  const me = await currentUser(env, req);
  if (area === "admin" && a1 === "import-featured" && m === "POST") {
    if (!me || !isAdmin(env, me))
      return err(403, "admin only");
    let added = 0;
    for (const f of FEATURED) {
      const id = `su-${f.n}`;
      if (await DB.prepare("SELECT 1 FROM posts WHERE id = ?").bind(id).first())
        continue;
      const u = new URL(`/community/su-${f.n}.webp`, req.url);
      const r = await (env.ASSETS ? env.ASSETS.fetch(new Request(u)) : fetch(u)).catch(() => null);
      if (!r || !r.ok)
        continue;
      const key = `p/${id}.webp`;
      await MEDIA.put(key, await r.arrayBuffer(), { httpMetadata: { contentType: "image/webp" } });
      await DB.prepare("INSERT INTO posts (id, user_id, species, caught_on, place, lake, img_key, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(id, me.id, f.species, f.date, "Halbinsel Au", "Z\xFCrichsee", key, f.order).run();
      added++;
    }
    return J({ added });
  }
  if (area === "me" && a1 === "push" && (m === "PUT" || m === "DELETE")) {
    if (!me)
      return err(401, "not signed in");
    const b = await req.json().catch(() => ({}));
    if (!b.endpoint || String(b.endpoint).length > 1e3)
      return err(400, "endpoint");
    const pid = await pushId(String(b.endpoint));
    await DB.prepare("UPDATE push_subs SET user_id = ? WHERE id = ?").bind(m === "PUT" ? me.id : null, pid).run().catch(() => void 0);
    return J({ ok: true });
  }
  if (area === "me" && a1 === "terms" && m === "PUT") {
    if (!me)
      return err(401, "not signed in");
    await DB.prepare("UPDATE users SET terms_at = COALESCE(terms_at, ?) WHERE id = ?").bind(now(), me.id).run();
    return J({ ok: true });
  }
  if (area === "me") {
    if (!me)
      return err(401, "not signed in");
    if (m === "GET")
      return J({ user: publicUser(me, true), admin: isAdmin(env, me), sub: { status: me.sub_status ?? "none", plan: me.sub_plan ?? null, until: me.sub_until ?? null } });
    if (m === "PUT") {
      const ct = req.headers.get("content-type") ?? "";
      let photoKey = me.photo_key;
      let b;
      if (ct.includes("multipart/form-data")) {
        const fd = await req.formData();
        b = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string"));
        if (fd.get("photo")) {
          const img = await readImage(fd.get("photo"), imgMax);
          if (typeof img === "string")
            return err(400, img);
          const k = `a/${me.id}-${rid(4)}.${img.type.split("/")[1] === "jpeg" ? "jpg" : img.type.split("/")[1]}`;
          await MEDIA.put(k, img.buf, { httpMetadata: { contentType: img.type } });
          if (me.photo_key)
            await MEDIA.delete(me.photo_key).catch(() => void 0);
          photoKey = k;
        }
      } else
        b = await req.json().catch(() => ({}));
      if ((b.removePhoto === "true" || b.removePhoto === true) && photoKey && photoKey === me.photo_key) {
        await MEDIA.delete(photoKey).catch(() => void 0);
        photoKey = null;
      }
      const name = clean(b.name, 60) || me.name;
      const phone = clean(b.phone, 20);
      if (phone && !/^\+?[0-9 ()-]{6,20}$/.test(phone))
        return err(400, "phone");
      const show = b.showPhone === true || b.showPhone === "true" ? 1 : 0;
      await DB.prepare("UPDATE users SET name = ?, phone = ?, show_phone = ?, spot = ?, photo_key = ? WHERE id = ?").bind(name, phone || null, show, clean(b.spot, 80) || null, photoKey, me.id).run();
      const u = await DB.prepare("SELECT * FROM users WHERE id = ?").bind(me.id).first();
      return J({ user: publicUser(u, true) });
    }
    if (m === "DELETE") {
      const keys = (await DB.prepare("SELECT img_key FROM posts WHERE user_id = ?").bind(me.id).all()).results.map((r) => r.img_key);
      if (me.photo_key)
        keys.push(me.photo_key);
      if (keys.length)
        await MEDIA.delete(keys).catch(() => void 0);
      await DB.batch([
        DB.prepare("DELETE FROM reports WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").bind(me.id, me.id),
        DB.prepare("DELETE FROM likes WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").bind(me.id, me.id),
        DB.prepare("DELETE FROM comment_reports WHERE user_id = ? OR comment_id IN (SELECT id FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?))").bind(me.id, me.id, me.id),
        DB.prepare("DELETE FROM comments WHERE user_id = ? OR post_id IN (SELECT id FROM posts WHERE user_id = ?)").bind(me.id, me.id),
        DB.prepare("DELETE FROM posts WHERE user_id = ?").bind(me.id),
        DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(me.id),
        DB.prepare("DELETE FROM follows WHERE follower = ? OR followee = ?").bind(me.id, me.id),
        DB.prepare("UPDATE push_subs SET user_id = NULL WHERE user_id = ?").bind(me.id),
        DB.prepare("DELETE FROM blocks WHERE blocker = ? OR blocked = ?").bind(me.id, me.id),
        DB.prepare("DELETE FROM users WHERE id = ?").bind(me.id)
      ]);
      return J({ ok: true }, 200, { "set-cookie": cookie("", 0) });
    }
    return err(405, "method");
  }
  const FEED = `SELECT p.*, u.name AS u_name, u.photo_key AS u_photo, u.verified AS u_verified,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS n_likes,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.hidden = 0) AS n_comments,
    (SELECT COUNT(*) FROM likes l2 WHERE l2.post_id = p.id AND l2.user_id = ?) AS liked
    FROM posts p JOIN users u ON u.id = p.user_id`;
  const NB = ` AND p.user_id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) AND p.user_id NOT IN (SELECT blocker FROM blocks WHERE blocked = ?)`;
  const myId = me?.id ?? "";
  const out = /* @__PURE__ */ __name((p) => ({ ...postOut(p), likes: p.n_likes, comments: p.n_comments, liked: !!p.liked, author: { id: p.user_id, name: p.u_name, photo: media(p.u_photo), verified: !!p.u_verified } }), "out");
  if (area === "u" && a1 && (a2 === "follow" || a2 === "block") && (m === "POST" || m === "DELETE")) {
    if (!me)
      return err(401, "not signed in");
    if (a1 === me.id)
      return err(400, "self");
    if (!await DB.prepare("SELECT 1 FROM users WHERE id = ?").bind(a1).first())
      return err(404, "not found");
    if (a2 === "follow") {
      if (m === "POST")
        await DB.prepare("INSERT OR IGNORE INTO follows (follower, followee, created) VALUES (?, ?, ?)").bind(me.id, a1, now()).run();
      else
        await DB.prepare("DELETE FROM follows WHERE follower = ? AND followee = ?").bind(me.id, a1).run();
      return J({ following: m === "POST" });
    }
    if (m === "POST")
      await DB.batch([
        DB.prepare("INSERT OR IGNORE INTO blocks (blocker, blocked, created) VALUES (?, ?, ?)").bind(me.id, a1, now()),
        DB.prepare("DELETE FROM follows WHERE (follower = ? AND followee = ?) OR (follower = ? AND followee = ?)").bind(me.id, a1, a1, me.id)
      ]);
    else
      await DB.prepare("DELETE FROM blocks WHERE blocker = ? AND blocked = ?").bind(me.id, a1).run();
    return J({ blocked: m === "POST" });
  }
  if (area === "u" && a1 && !a2 && m === "GET") {
    const u = await DB.prepare("SELECT * FROM users WHERE id = ?").bind(a1).first();
    if (!u)
      return err(404, "not found");
    const blocked = me ? !!await DB.prepare("SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?").bind(me.id, u.id).first() : false;
    const blockedMe = me ? !!await DB.prepare("SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?").bind(u.id, me.id).first() : false;
    const posts = blocked || blockedMe ? [] : (await DB.prepare(`${FEED} WHERE p.user_id = ? AND p.hidden = 0 ORDER BY p.created DESC LIMIT 60`).bind(myId, u.id).all()).results;
    const c = await DB.prepare("SELECT (SELECT COUNT(*) FROM follows WHERE followee = ?) AS fr, (SELECT COUNT(*) FROM follows WHERE follower = ?) AS fg, (SELECT COUNT(*) FROM follows WHERE follower = ? AND followee = ?) AS me_f").bind(u.id, u.id, myId, u.id).first();
    return J({ user: publicUser(u, me?.id === u.id), posts: posts.map(out), followers: c?.fr ?? 0, followingN: c?.fg ?? 0, following: !!c?.me_f, blocked });
  }
  if (area === "activity") {
    if (!me)
      return err(401, "not signed in");
    if (m === "PUT") {
      await DB.prepare("UPDATE users SET seen_activity = ? WHERE id = ?").bind(now(), me.id).run();
      return J({ ok: true });
    }
    const wrap = /* @__PURE__ */ __name((inner) => `SELECT * FROM (${inner}) a JOIN users u ON u.id = a.actor WHERE a.actor NOT IN (SELECT blocked FROM blocks WHERE blocker = ?1) ORDER BY a.created DESC LIMIT 60`, "wrap");
    const [r1, r2] = await Promise.all([
      DB.prepare(wrap(`SELECT 'like' AS kind, l.created, l.user_id AS actor, p.id AS post_id, p.img_key, NULL AS body FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?1 AND l.user_id != ?1
        UNION ALL SELECT 'comment', c.created, c.user_id, p.id, p.img_key, c.body FROM comments c JOIN posts p ON p.id = c.post_id WHERE p.user_id = ?1 AND c.user_id != ?1 AND c.hidden = 0
        UNION ALL SELECT 'follow', f.created, f.follower, NULL, NULL, NULL FROM follows f WHERE f.followee = ?1`)).bind(me.id).all(),
      DB.prepare(wrap(`SELECT 'reply' AS kind, c.created, c.user_id AS actor, p.id AS post_id, p.img_key, c.body FROM comments c JOIN comments mine ON mine.id = c.parent_id JOIN posts p ON p.id = c.post_id
          WHERE mine.user_id = ?1 AND c.user_id != ?1 AND p.user_id != ?1 AND c.hidden = 0
        UNION ALL SELECT 'mention', c.created, c.user_id, p.id, p.img_key, c.body FROM comments c JOIN posts p ON p.id = c.post_id
          WHERE c.user_id != ?1 AND p.user_id != ?1 AND c.hidden = 0 AND ?2 != '' AND instr(lower(c.body), '@' || ?2) > 0
          AND (c.parent_id IS NULL OR c.parent_id NOT IN (SELECT id FROM comments WHERE user_id = ?1))
        UNION ALL SELECT 'post', p.created, p.user_id, p.id, p.img_key, p.caption FROM posts p WHERE p.hidden = 0 AND p.created > ?3 AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?1)`)).bind(me.id, firstName(me.name), now() - 7 * 864e5).all()
    ]);
    const rows = [...r1.results, ...r2.results].sort((x, y) => y.created - x.created).slice(0, 60);
    const seen = me.seen_activity ?? 0;
    return J({ unseen: rows.filter((r) => r.created > seen).length, items: rows.map((r) => ({ kind: r.kind, created: r.created, post: r.post_id ? { id: r.post_id, img: media(r.img_key) } : null, body: r.body ? r.body.slice(0, 120) : null, actor: { id: r.actor, name: r.name, photo: media(r.photo_key), verified: !!r.verified } })) });
  }
  if (area === "comments" && a1) {
    if (!me)
      return err(401, "not signed in");
    const c = await DB.prepare("SELECT * FROM comments WHERE id = ?").bind(a1).first();
    if (!c)
      return err(404, "not found");
    if (m === "DELETE") {
      const owner = await DB.prepare("SELECT user_id FROM posts WHERE id = ?").bind(c.post_id).first();
      if (c.user_id !== me.id && owner?.user_id !== me.id && !isAdmin(env, me))
        return err(403, "forbidden");
      await DB.batch([DB.prepare("DELETE FROM comment_reports WHERE comment_id = ?").bind(a1), DB.prepare("DELETE FROM comments WHERE id = ?").bind(a1)]);
      return J({ ok: true });
    }
    if (m === "POST" && a2 === "report") {
      const had = await DB.prepare("SELECT 1 FROM comment_reports WHERE comment_id = ? AND user_id = ?").bind(a1, me.id).first();
      if (!had)
        await DB.batch([
          DB.prepare("INSERT INTO comment_reports (comment_id, user_id) VALUES (?, ?)").bind(a1, me.id),
          DB.prepare("UPDATE comments SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 OR ? = 1 THEN 1 ELSE hidden END WHERE id = ?").bind(isAdmin(env, me) ? 1 : 0, a1)
        ]);
      return J({ ok: true });
    }
    return err(405, "method");
  }
  if (area === "posts") {
    if (!a1 && m === "GET") {
      const q = new URL(req.url).searchParams;
      const before = Number(q.get("before")) || now() + 1;
      const lake = clean(q.get("lake"), 40);
      const species = clean(q.get("species"), 40);
      const following = q.get("feed") === "following" && me;
      if (q.get("feed") === "foryou" && !lake && !species) {
        const off = Math.max(0, Math.min(600, Number(q.get("offset")) || 0));
        const myLake = clean(q.get("myLake"), 40), tg = (q.get("targets") ?? "").split(",").map((x) => clean(x, 40)).filter(Boolean).slice(0, 12);
        const rows2 = (await DB.prepare(`SELECT * FROM (${FEED} WHERE p.hidden = 0${NB}) x ORDER BY
            (100.0 / (1 + (? - x.created) / 86400000.0)) + x.n_likes * 4 + x.n_comments * 3
            + CASE WHEN x.lake = ? THEN 25 ELSE 0 END
            + CASE WHEN x.species IN (SELECT value FROM json_each(?)) THEN 15 ELSE 0 END
            + CASE WHEN x.user_id IN (SELECT followee FROM follows WHERE follower = ?) THEN 30 ELSE 0 END DESC, x.created DESC LIMIT 30 OFFSET ?`).bind(myId, myId, myId, now(), myLake, JSON.stringify(tg), myId, off).all()).results;
        return J({ posts: rows2.map(out) });
      }
      const where = [" AND p.created < ?", lake ? " AND p.lake = ?" : "", species ? " AND p.species = ?" : "", following ? " AND p.user_id IN (SELECT followee FROM follows WHERE follower = ?)" : ""].join("");
      const rows = (await DB.prepare(`${FEED} WHERE p.hidden = 0${NB}${where} ORDER BY p.created DESC LIMIT 30`).bind(...[myId, myId, myId, before, ...lake ? [lake] : [], ...species ? [species] : [], ...following ? [myId] : []]).all()).results;
      return J({ posts: rows.map(out) });
    }
    if (a1 === "today" && m === "GET") {
      const rows = (await DB.prepare(`SELECT lake, species, COUNT(*) AS n, MAX(created) AS last FROM posts
        WHERE hidden = 0 AND COALESCE(kind, 'catch') = 'catch' AND caught_on = ? AND lake IS NOT NULL AND lake != '' GROUP BY lake, species`).bind(zurichDay()).all()).results;
      const by = /* @__PURE__ */ new Map();
      for (const r of rows) {
        const g = by.get(r.lake) ?? { lake: r.lake, n: 0, last: 0, species: {} };
        g.n += r.n;
        g.last = Math.max(g.last, r.last);
        g.species[r.species] = r.n;
        by.set(r.lake, g);
      }
      return J({ day: zurichDay(), lakes: [...by.values()].sort((a, b) => b.n - a.n || b.last - a.last) });
    }
    if (a1 === "top" && m === "GET") {
      const rows = (await DB.prepare(`SELECT * FROM (${FEED} WHERE p.hidden = 0${NB} AND p.created > ? AND COALESCE(p.kind, 'catch') = 'catch') WHERE n_likes > 0 ORDER BY n_likes DESC, created DESC LIMIT 6`).bind(myId, myId, myId, now() - 7 * 864e5).all()).results;
      return J({ posts: rows.map(out) });
    }
    if (a1 && !a2 && m === "GET") {
      const p = await DB.prepare(`${FEED} WHERE p.id = ? AND p.hidden = 0${NB}`).bind(myId, a1, myId, myId).first();
      return p ? J({ post: out(p) }) : err(404, "not found");
    }
    if (!a1 && m === "POST") {
      if (!me)
        return err(401, "not signed in");
      if (!me.terms_at)
        return err(428, "terms");
      const today = await DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND created > ?").bind(me.id, now() - 864e5).first();
      if ((today?.n ?? 0) >= 20)
        return err(429, "daily limit");
      const fd = await req.formData();
      const question = fd.get("kind") === "q";
      const img = question ? null : await readImage(fd.get("photo"), imgMax);
      if (typeof img === "string")
        return err(400, img);
      const species = clean(fd.get("species"), 40);
      const caught = clean(fd.get("caughtOn"), 10);
      if (!species)
        return err(400, "species");
      if (!/^\d{4}-\d{2}(-\d{2})?$/.test(caught) || caught > new Date(now() + 864e5).toISOString().slice(0, 10))
        return err(400, "date");
      const len = Number(fd.get("lengthCm"));
      const lengthCm = Number.isFinite(len) && len >= 3 && len <= 250 ? Math.round(len) : null;
      const caption = clean(fd.get("caption"), 500);
      if (caption && offensive(caption))
        return err(422, "offensive");
      if (question && caption.length < 8)
        return err(400, "question");
      const method = clean(fd.get("method"), 40) || null;
      let cond = null;
      try {
        const c = JSON.parse(String(fd.get("cond") ?? "null"));
        if (c && typeof c === "object") {
          const o = {};
          for (const k of ["water", "air", "wind", "gust", "dir", "pressure", "cloud"]) {
            const v = Number(c[k]);
            if (Number.isFinite(v) && Math.abs(v) < 2e3)
              o[k] = Math.round(v * 10) / 10;
          }
          if (Object.keys(o).length)
            cond = JSON.stringify(o);
        }
      } catch {
      }
      const id = rid(10);
      let key = "";
      if (img) {
        key = `p/${id}.${img.type.split("/")[1] === "jpeg" ? "jpg" : img.type.split("/")[1]}`;
        await MEDIA.put(key, img.buf, { httpMetadata: { contentType: img.type } });
      }
      await DB.prepare("INSERT INTO posts (id, user_id, species, caught_on, place, lake, img_key, created, caption, length_cm, method, cond, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, me.id, species, caught, clean(fd.get("place"), 80) || null, clean(fd.get("lake"), 40) || null, key, now(), caption || null, question ? null : lengthCm, question ? null : method, question ? null : cond, question ? "q" : "catch").run();
      const p = await DB.prepare(`${FEED} WHERE p.id = ?`).bind(me.id, id).first();
      return J({ post: out(p) }, 201);
    }
    if (a1 && a2 === "like" && m === "POST") {
      if (!me)
        return err(401, "not signed in");
      const p = await DB.prepare("SELECT id FROM posts WHERE id = ? AND hidden = 0").bind(a1).first();
      if (!p)
        return err(404, "not found");
      const had = await DB.prepare("SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?").bind(a1, me.id).first();
      if (had)
        await DB.prepare("DELETE FROM likes WHERE post_id = ? AND user_id = ?").bind(a1, me.id).run();
      else
        await DB.prepare("INSERT OR IGNORE INTO likes (post_id, user_id, created) VALUES (?, ?, ?)").bind(a1, me.id, now()).run();
      const n = await DB.prepare("SELECT COUNT(*) AS n FROM likes WHERE post_id = ?").bind(a1).first();
      return J({ liked: !had, likes: n?.n ?? 0 });
    }
    if (a1 && a2 === "comments" && m === "GET") {
      const rows = (await DB.prepare(`SELECT c.id, c.body, c.created, c.user_id, c.parent_id, u.name, u.photo_key, u.verified FROM comments c JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ? AND c.hidden = 0 AND c.user_id NOT IN (SELECT blocked FROM blocks WHERE blocker = ?) ORDER BY c.created ASC LIMIT 200`).bind(a1, myId).all()).results;
      return J({ comments: rows.map((c) => ({ id: c.id, body: c.body, created: c.created, parent: c.parent_id ?? null, mine: c.user_id === me?.id, author: { id: c.user_id, name: c.name, photo: media(c.photo_key), verified: !!c.verified } })) });
    }
    if (a1 && a2 === "comments" && m === "POST") {
      if (!me)
        return err(401, "not signed in");
      const p = await DB.prepare("SELECT id FROM posts WHERE id = ? AND hidden = 0").bind(a1).first();
      if (!p)
        return err(404, "not found");
      const b = await req.json().catch(() => ({}));
      const body = clean(b.body, 500);
      const parent = b.parent ? (await DB.prepare("SELECT id FROM comments WHERE id = ? AND post_id = ?").bind(clean(b.parent, 20), a1).first())?.id ?? null : null;
      if (!body)
        return err(400, "empty");
      if (!me.terms_at)
        return err(428, "terms");
      if (offensive(body))
        return err(422, "offensive");
      const today = await DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created > ?").bind(me.id, now() - 864e5).first();
      if ((today?.n ?? 0) >= 100)
        return err(429, "daily limit");
      const id = rid(10);
      await DB.prepare("INSERT INTO comments (id, post_id, user_id, body, created, parent_id) VALUES (?, ?, ?, ?, ?, ?)").bind(id, a1, me.id, body, now(), parent).run();
      return J({ comment: { id, body, created: now(), parent, mine: true, author: { id: me.id, name: me.name, photo: media(me.photo_key), verified: !!me.verified } } }, 201);
    }
    if (a1 && a2 === "report" && m === "POST") {
      if (!me)
        return err(401, "not signed in");
      const p = await DB.prepare("SELECT id FROM posts WHERE id = ?").bind(a1).first();
      if (!p)
        return err(404, "not found");
      const had = await DB.prepare("SELECT 1 FROM reports WHERE post_id = ? AND user_id = ?").bind(a1, me.id).first();
      if (!had) {
        await DB.batch([
          DB.prepare("INSERT INTO reports (post_id, user_id, created) VALUES (?, ?, ?)").bind(a1, me.id, now()),
          // hidden automatically after 3 reports, or at once when the developer reports it
          DB.prepare("UPDATE posts SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 OR ? = 1 THEN 1 ELSE hidden END WHERE id = ?").bind(isAdmin(env, me) ? 1 : 0, a1)
        ]);
      }
      return J({ ok: true });
    }
    if (a1 && !a2 && m === "DELETE") {
      if (!me)
        return err(401, "not signed in");
      const p = await DB.prepare("SELECT * FROM posts WHERE id = ?").bind(a1).first();
      if (!p)
        return err(404, "not found");
      if (p.user_id !== me.id && !isAdmin(env, me))
        return err(403, "forbidden");
      if (p.img_key)
        await MEDIA.delete(p.img_key).catch(() => void 0);
      await DB.batch([
        DB.prepare("DELETE FROM reports WHERE post_id = ?").bind(a1),
        DB.prepare("DELETE FROM likes WHERE post_id = ?").bind(a1),
        DB.prepare("DELETE FROM comment_reports WHERE comment_id IN (SELECT id FROM comments WHERE post_id = ?)").bind(a1),
        DB.prepare("DELETE FROM comments WHERE post_id = ?").bind(a1),
        DB.prepare("DELETE FROM posts WHERE id = ?").bind(a1)
      ]);
      return J({ ok: true });
    }
  }
  return err(404, "not found");
}
var J, err, now, zurichDay, b64url, fromB64url, rid, sha, clean, SCHEMA2, MIGRATIONS2, BAD, firstName, offensive, D1_MEDIA_MAX, FEATURED, jwksCache, COOKIE, SESSION_DAYS, cookie, isAdmin, media, publicUser, IMG_TYPES, MAX_IMG, schemaReady, postOut;
var init_community = __esm({
  "lib/community.ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_billing();
    init_push();
    init_core();
    J = /* @__PURE__ */ __name((body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } }), "J");
    err = /* @__PURE__ */ __name((status, error) => J({ error }, status), "err");
    now = /* @__PURE__ */ __name(() => Date.now(), "now");
    zurichDay = /* @__PURE__ */ __name((t = now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(t), "zurichDay");
    b64url = /* @__PURE__ */ __name((b) => btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64url");
    fromB64url = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)), "fromB64url");
    rid = /* @__PURE__ */ __name((n = 16) => b64url(crypto.getRandomValues(new Uint8Array(n))), "rid");
    sha = /* @__PURE__ */ __name(async (s) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), "sha");
    clean = /* @__PURE__ */ __name((v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "", "clean");
    SCHEMA2 = `
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE, email TEXT, name TEXT NOT NULL, photo_key TEXT, phone TEXT, show_phone INTEGER NOT NULL DEFAULT 0, spot TEXT, verified INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL,
  ref_code TEXT UNIQUE, referred_by TEXT, stripe_customer TEXT UNIQUE, sub_status TEXT NOT NULL DEFAULT 'none', sub_plan TEXT, sub_until INTEGER, pay_fp TEXT);
CREATE TABLE IF NOT EXISTS payments (invoice_id TEXT PRIMARY KEY, charge_id TEXT, user_id TEXT NOT NULL, amount_rp INTEGER NOT NULL, fp TEXT, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS payments_charge ON payments(charge_id);
CREATE TABLE IF NOT EXISTS ledger (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount_rp INTEGER NOT NULL, kind TEXT NOT NULL, source TEXT, friend_id TEXT, created INTEGER NOT NULL, available_at INTEGER NOT NULL, UNIQUE (kind, source, user_id));
CREATE INDEX IF NOT EXISTS ledger_user ON ledger(user_id);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, items TEXT NOT NULL, total_rp INTEGER NOT NULL, address TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, species TEXT NOT NULL, caught_on TEXT NOT NULL, place TEXT, lake TEXT, img_key TEXT NOT NULL, created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, caption TEXT, length_cm INTEGER);
CREATE TABLE IF NOT EXISTS likes (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, user_id TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS comments_post ON comments(post_id, created);
CREATE TABLE IF NOT EXISTS comment_reports (comment_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (comment_id, user_id));
CREATE INDEX IF NOT EXISTS posts_created ON posts(created DESC);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, created DESC);
CREATE TABLE IF NOT EXISTS reports (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS email_tokens (hash TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT, ip TEXT, created INTEGER NOT NULL, expires INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS follows (follower TEXT NOT NULL, followee TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (follower, followee));
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee, created DESC);
CREATE TABLE IF NOT EXISTS blocks (blocker TEXT NOT NULL, blocked TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (blocker, blocked));
CREATE INDEX IF NOT EXISTS likes_created ON likes(created DESC);
`;
    MIGRATIONS2 = ["ALTER TABLE posts ADD COLUMN kind TEXT", "ALTER TABLE comments ADD COLUMN parent_id TEXT", "ALTER TABLE posts ADD COLUMN method TEXT", "ALTER TABLE posts ADD COLUMN cond TEXT", "ALTER TABLE users ADD COLUMN terms_at INTEGER", "ALTER TABLE users ADD COLUMN seen_activity INTEGER"];
    BAD = ["arschloch", "hurensohn", "wichser", "fotze", "missgeburt", "schlampe", "nigger", "neger", "kanake", "fuck", "fucking", "motherfucker", "cunt", "faggot", "retard", "putain", "connard", "salope", "encul\xE9", "pute", "stronzo", "vaffanculo", "puttana", "troia", "frocio", "orospu", "pi\xE7", "siktir", "am\u0131na", "yarrak", "pi\u010Dka", "kurva", "jebem", "peder", "kurwa"];
    firstName = /* @__PURE__ */ __name((n) => (n.trim().split(/\s+/)[0] ?? "").toLowerCase().slice(0, 30), "firstName");
    offensive = /* @__PURE__ */ __name((text) => {
      const w = text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u);
      return w.some((x) => BAD.includes(x));
    }, "offensive");
    D1_MEDIA_MAX = 195e4;
    __name(d1Media, "d1Media");
    FEATURED = [
      { n: 1, species: "Hecht", date: "2026-11-03", order: Date.UTC(2026, 10, 3, 12, 0) },
      { n: 2, species: "Egli", date: "2026-11-03", order: Date.UTC(2026, 10, 3, 11, 59) },
      ...[3, 4, 5, 6, 7, 8, 9].map((n) => ({ n, species: "Egli", date: "2026-10", order: Date.UTC(2026, 9, 31, 12, 0) - n * 6e4 }))
    ];
    jwksCache = null;
    __name(googleKeys, "googleKeys");
    __name(verifyGoogle, "verifyGoogle");
    COOKIE = "af_s";
    SESSION_DAYS = 90;
    __name(tokenFrom, "tokenFrom");
    cookie = /* @__PURE__ */ __name((tok, maxAge) => `${COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`, "cookie");
    __name(currentUser, "currentUser");
    isAdmin = /* @__PURE__ */ __name((env, u) => !!u?.email && (env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((x) => x.trim()).includes(u.email.toLowerCase()), "isAdmin");
    media = /* @__PURE__ */ __name((k) => k ? `/api/media/${k}` : null, "media");
    publicUser = /* @__PURE__ */ __name((u, self = false) => ({
      id: u.id,
      name: u.name,
      photo: media(u.photo_key),
      spot: u.spot,
      verified: !!u.verified,
      phone: self || u.show_phone ? u.phone : null,
      ...self ? { email: u.email, showPhone: !!u.show_phone, terms: !!u.terms_at } : {}
    }), "publicUser");
    __name(startSession, "startSession");
    IMG_TYPES = ["image/jpeg", "image/webp", "image/png"];
    MAX_IMG = 3 * 1024 * 1024;
    __name(readImage, "readImage");
    schemaReady = false;
    __name(community, "community");
    postOut = /* @__PURE__ */ __name((p, u) => ({
      id: p.id,
      species: p.species,
      caughtOn: p.caught_on,
      place: p.place,
      lake: p.lake,
      img: media(p.img_key),
      created: p.created,
      caption: p.caption ?? null,
      lengthCm: p.length_cm ?? null,
      kind: p.kind === "q" ? "q" : "catch",
      method: p.method ?? null,
      cond: (() => {
        try {
          return p.cond ? JSON.parse(p.cond) : null;
        } catch {
          return null;
        }
      })(),
      ...u ? { author: { id: u.id, name: u.name, photo: media(u.photo_key), verified: !!u.verified } } : {}
    }), "postOut");
  }
});

// api/[[path]].ts
var mem, lastPut, makeStore, routes2, COMMUNITY, onRequest;
var init_path = __esm({
  "api/[[path]].ts"() {
    "use strict";
    init_functionsRoutes_0_11906810989803773();
    init_canton();
    init_lake();
    init_level();
    init_observations();
    init_cache();
    init_http();
    init_community();
    init_push();
    mem = /* @__PURE__ */ new Map();
    lastPut = /* @__PURE__ */ new Map();
    makeStore = /* @__PURE__ */ __name((kv) => ({
      async get(k) {
        const m = mem.get(k);
        if (m)
          return m;
        if (!kv)
          return null;
        const v = await kv.get(`lg:${k}`, "json").catch(() => null);
        if (v)
          mem.set(k, v);
        return v;
      },
      async set(k, v) {
        mem.set(k, v);
        if (!kv)
          return;
        const now2 = Date.now();
        if (now2 - (lastPut.get(k) ?? 0) < 30 * 6e4)
          return;
        lastPut.set(k, now2);
        await kv.put(`lg:${k}`, JSON.stringify(v), { expirationTtl: 7 * 86400 }).catch(() => void 0);
      }
    }), "makeStore");
    routes2 = {
      canton: canton_default,
      lake: lake_default,
      level: level_default,
      observations: observations_default,
      health: () => json({ error: "no server check on this host" }, 404, 300),
      verification: () => json({ error: "verification history not available on this host" }, 404, 600)
    };
    COMMUNITY = /* @__PURE__ */ new Set(["auth", "me", "u", "posts", "media", "wallet", "referral", "billing", "orders", "admin", "comments", "activity"]);
    onRequest = /* @__PURE__ */ __name(async (ctx) => {
      setStoreImpl(makeStore(ctx.env.KV));
      const p = ctx.params.path;
      const parts = Array.isArray(p) ? p : p ? [p] : [];
      const name = parts[0];
      if (name && COMMUNITY.has(name)) {
        try {
          return await community(ctx.request, ctx.env, parts);
        } catch (e) {
          return json({ error: String(e instanceof Error ? e.message : e) }, 500);
        }
      }
      if (name === "push") {
        try {
          return await push(ctx.request, ctx.env, parts);
        } catch (e) {
          return json({ error: String(e instanceof Error ? e.message : e) }, 500);
        }
      }
      const h = name ? routes2[name] : void 0;
      if (!h)
        return json({ error: "not found" }, 404);
      try {
        return await h(ctx.request);
      } catch (e) {
        return json({ error: String(e instanceof Error ? e.message : e) }, 500);
      }
    }, "onRequest");
  }
});

// ../.wrangler/tmp/pages-fgXNKz/functionsRoutes-0.11906810989803773.mjs
var routes;
var init_functionsRoutes_0_11906810989803773 = __esm({
  "../.wrangler/tmp/pages-fgXNKz/functionsRoutes-0.11906810989803773.mjs"() {
    "use strict";
    init_path();
    routes = [
      {
        routePath: "/api/:path*",
        mountPath: "/api",
        method: "",
        middlewares: [],
        modules: [onRequest]
      }
    ];
  }
});

// ../.wrangler/tmp/bundle-w97Ut8/middleware-loader.entry.ts
init_functionsRoutes_0_11906810989803773();

// ../.wrangler/tmp/bundle-w97Ut8/middleware-insertion-facade.js
init_functionsRoutes_0_11906810989803773();

// ../node_modules/wrangler/templates/pages-template-worker.ts
init_functionsRoutes_0_11906810989803773();

// ../node_modules/path-to-regexp/dist.es2015/index.js
init_functionsRoutes_0_11906810989803773();
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: () => {
            isFailOpen = true;
          }
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");

// ../node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
init_functionsRoutes_0_11906810989803773();
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
init_functionsRoutes_0_11906810989803773();
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// ../.wrangler/tmp/bundle-w97Ut8/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;

// ../node_modules/wrangler/templates/middleware/common.ts
init_functionsRoutes_0_11906810989803773();
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// ../.wrangler/tmp/bundle-w97Ut8/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
__name(__Facade_ScheduledController__, "__Facade_ScheduledController__");
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=functionsWorker-0.6748238358327623.mjs.map
