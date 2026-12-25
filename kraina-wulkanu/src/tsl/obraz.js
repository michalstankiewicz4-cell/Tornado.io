/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, floor, float, If, fract, sin, dot, length, cross, normalize, pow, smoothstep, add, bool, select, exp, mul, vec2, sqrt, sub, mix, step, max, min, vec4, ivec2, Loop, int, clamp, div, abs, acos, atan, asin, mat3 } from 'three/tsl';
import { uPix, uBs, uTan, lind, uDe_f, uSun, uGw, uMd, uCi, uO, uTm, uSc_f, uPl, uVs, uVd_f, uVo_f, uCh, uMg, uGr, uWn, uCd_f, uCo_f, uHl, uKs, uOv, uTe, uX_s, uBl_s, uEx, uEj, uRes, uFx_s } from '../dane.js';
import { ign, fb } from './szum.js';
import { air, sunT, irr, phM } from './atmosfera.js';
import { hs, H } from './kafelki.js';
import { hz, naloz, opad } from './pogoda.js';



export const star = /*@__PURE__*/ Fn( ( [ d ] ) => {

	const q = vec3( d.mul( 190. ) ).toVar();
	const i = vec3( floor( q ) ).toVar();
	const s = float( 0. ).toVar();

	If( true, () => {

		const h = vec3( fract( sin( vec3( dot( i, vec3( 12.99, 78.23, 37.72 ) ), dot( i, vec3( 39.35, 11.13, 83.15 ) ), dot( i, vec3( 73.16, 52.23, 9.15 ) ) ) ).mul( 43758.55 ) ) ).toVar();
		const c = vec3( i.add( .5 ).add( h.sub( .5 ).mul( .7 ) ) ).toVar();
		const r = float( length( cross( normalize( c ), d ) ).mul( 190. ) ).toVar();
		const b = float( pow( h.x, 46. ).mul( 1.6 ) ).toVar();
		s.addAssign( b.mul( smoothstep( add( .11, uPix.mul( 150. ) ), .0, r ) ) );

	} );

	return s;

}, { d: 'vec3', return: 'float' } );

export const zlozF = /*@__PURE__*/ Fn( ( [ vUv, px, fc ] ) => {

	const c = vec3( uBs.mul( vec3( vUv.mul( 2. ).sub( 1. ).mul( uTan ), - 1. ) ) ).toVar();
	const cl = float( length( c ) ).toVar();
	const d = vec3( c.div( cl ) ).toVar();
	const dv = float( lind( uDe_f( px, 0 ).r ) ).toVar();
	const sky = bool( dv.greaterThan( 2.4e5 ) ).toVar();
	const ds = float( dv.mul( cl ) ).toVar();
	const jt = float( ign( fc ).sub( .5 ) ).toVar();
	const a1 = air( d, select( sky, 3e5, ds ), select( sky, 18, 10 ), jt ).toVar();
	const T = vec3( a1.get( 'T' ) ).toVar();
	const L = vec3( a1.get( 'L' ) ).toVar();
	const S = vec3( 0 ).toVar();

	If( sky, () => {

		const mu = float( dot( d, uSun ) ).toVar();
		S.assign( vec3( 0. ) );
		const dg = vec3( uGw.mul( d ) ).toVar();
		const n = float( star( dg ).mul( smoothstep( - .02, - .16, uSun.z ) ) ).toVar();
		S.addAssign( vec3( .85, .92, 1.1 ).mul( n ).mul( .034 ) );
		const g = vec3( normalize( vec3( .42, .55, .72 ) ) ).toVar();
		const mw = float( exp( pow( dot( dg, g ).mul( 4.2 ), 2. ).negate() ) ).toVar();
		S.addAssign( vec3( .0011, .00105, .0012 ).mul( mw ).mul( smoothstep( - .06, - .22, uSun.z ) ).mul( add( .4, mul( 1.2, fb( dg.xy.mul( 7. ).add( dg.z.mul( 3. ) ) ) ) ) ) );
		const sd = float( smoothstep( .00490, .00440, length( d.sub( uSun ) ) ) ).toVar();
		S.addAssign( vec3( 1., .96, .9 ).mul( sd ).mul( 1350. ) );

		If( true, () => {

			const mm = float( dot( d, uMd ) ).toVar();

			If( mm.greaterThan( .99997 ), () => {

				const e1 = vec3( normalize( cross( uMd, vec3( 0., 0., 1. ) ) ) ).toVar(), e2 = vec3( cross( e1, uMd ) ).toVar();
				const q = vec2( vec2( dot( d, e1 ), dot( d, e2 ) ).div( .00452 ) ).toVar();
				const r2 = float( dot( q, q ) ).toVar();

				If( r2.lessThan( 1. ), () => {

					const nn = vec3( e1.mul( q.x ).add( e2.mul( q.y ) ).sub( uMd.mul( sqrt( sub( 1., r2 ) ) ) ) ).toVar();
					const ma = float( smoothstep( .40, .62, fb( q.mul( 1.9 ).add( 4. ) ).mul( .75 ).add( fb( q.mul( 5. ).add( 9. ) ).mul( .25 ) ) ) ).toVar();
					const lt = float( smoothstep( - .03, .25, dot( nn, uSun ) ) ).toVar();
					S.assign( vec3( 1., .96, .88 ).mul( lt.mul( .11 ).mul( mix( 1., .42, ma ) ).add( .0011 ) ).mul( smoothstep( 1., .90, r2 ) ).add( S.mul( smoothstep( .90, 1., r2 ) ) ) );

				} );

			} );

		} );

		S.mulAssign( step( - .02, d.z.add( .05 ) ) );

		If( d.z.greaterThan( .006 ).and( uCi.greaterThan( .01 ) ), () => {

			const t = float( sub( 9500., uO.z ).div( d.z.add( .012 ) ) ).toVar();
			const p = vec2( uO.xy.add( d.xy.mul( t ) ).mul( 1e-4 ) ).toVar();
			p.x.subAssign( uTm.mul( 2.2e-4 ) );
			const w = vec2( p.add( mul( .38, vec2( fb( p.mul( 1.1 ).add( 3. ) ), fb( p.mul( 1.1 ).add( 31. ) ) ) ) ) ).toVar();
			const a = float( fb( vec2( w.x.mul( .9 ).add( w.y.mul( .35 ) ), w.y.mul( 3.1 ).sub( w.x.mul( .6 ) ) ).mul( 1.4 ) ) ).toVar(), b = float( fb( w.mul( vec2( 5., 17. ) ) ) ).toVar();
			const k = float( smoothstep( .50, .86, a.mul( .86 ).add( mul( .17, b ) ) ).mul( .40 ).mul( smoothstep( .45, .62, fb( p.mul( .33 ).add( 11. ) ) ) ) ).toVar();
			k.mulAssign( uCi.mul( smoothstep( .006, .07, d.z ) ).mul( smoothstep( 200000., 60000., t ) ) );
			const cT = vec3( 0 ).toVar();
			const ph = float( add( .55, mul( 1.6, pow( max( mu, 0. ), 6. ) ) ) ).toVar();
			const cc = vec3( sunT( 9500. ).mul( ph ).mul( .20 ).add( irr( 4000. ).mul( .30 ) ).add( vec3( .0010, .0014, .002 ) ) ).toVar();
			const far = float( t.mul( 1. ) ).toVar();
			const a2 = air( d, min( far, 2.4e5 ), 8, jt ).toVar();
			const aL = vec3( a2.get( 'L' ) ).toVar();
			cT.assign( a2.get( 'T' ) );
			L.assign( mix( L, aL.add( cc.mul( cT ) ), k ) );
			T.mulAssign( sub( 1., k ) );

		} );

	} ).Else( () => {

		S.assign( uSc_f( px, 0 ).rgb );

	} );

	const Vs = float( 0. ).toVar(), Ws = float( 0. ).toVar();
	const v1 = vec4( 0. ).toVar(), v2 = vec4( 0. ).toVar();
	const D1 = float( 0. ).toVar(), D2 = float( 0. ).toVar();

	If( uPl.greaterThan( 0. ), () => {

		const q = vec2( vec2( vUv.x, sub( 1., vUv.y ) ).mul( uVs ).sub( .5 ) ).toVar(), f = vec2( fract( q ) ).toVar();
		const b = ivec2( floor( q ) ).toVar();
		const ws = float( 0. ).toVar(), ref = float( ds ).toVar();

		If( sky, () => {

			ref.assign( 1e6 );

		} );

		Loop( 4, ( { i } ) => {

			const ix = int( i.sub( i.div( 2 ).mul( 2 ) ) ).toVar(), iy = int( i.div( 2 ) ).toVar();
			const e = ivec2( clamp( b.add( ivec2( ix, iy ) ), ivec2( 0, 0 ), ivec2( uVs ).sub( ivec2( 1, 1 ) ) ) ).toVar();
			const g = vec2( uVd_f( e, 0 ).rg ).toVar();
			const w = float( select( ix.equal( 1 ), f.x, sub( 1., f.x ) ).mul( select( iy.equal( 1 ), f.y, sub( 1., f.y ) ) ).add( .002 ) ).toVar();
			w.mulAssign( div( 1., add( 1., pow( abs( g.r.sub( ref ) ).div( ref.mul( .03 ).add( 20. ) ), 2. ) ) ) );
			v1.addAssign( uVo_f( e, 0 ).mul( w ) );
			D1.addAssign( g.g.mul( w ) );
			ws.addAssign( w );

		} );

		v1.divAssign( ws );
		D1.divAssign( ws );

	} );

	If( uCh.x.greaterThan( .01 ).or( uMg.x.greaterThan( 0. ) ).or( uGr.w.greaterThan( 0. ) ).or( uWn.x.greaterThan( 0. ) ), () => {

		const q = vec2( vec2( vUv.x, sub( 1., vUv.y ) ).mul( uVs ).sub( .5 ) ).toVar(), f = vec2( fract( q ) ).toVar();
		const b = ivec2( floor( q ) ).toVar();
		const ws = float( 0. ).toVar(), ref = float( ds ).toVar();

		If( sky, () => {

			ref.assign( 1e6 );

		} );

		Loop( 4, ( { i } ) => {

			const ix = int( i.sub( i.div( 2 ).mul( 2 ) ) ).toVar(), iy = int( i.div( 2 ) ).toVar();
			const e = ivec2( clamp( b.add( ivec2( ix, iy ) ), ivec2( 0, 0 ), ivec2( uVs ).sub( ivec2( 1, 1 ) ) ) ).toVar();
			const g = vec4( uCd_f( e, 0 ) ).toVar();
			const w = float( select( ix.equal( 1 ), f.x, sub( 1., f.x ) ).mul( select( iy.equal( 1 ), f.y, sub( 1., f.y ) ) ).add( .002 ) ).toVar();
			w.mulAssign( div( 1., add( 1., pow( abs( g.r.sub( ref ) ).div( ref.mul( .03 ).add( 20. ) ), 2. ) ) ) );
			v2.addAssign( uCo_f( e, 0 ).mul( w ) );
			D2.addAssign( g.g.mul( w ) );
			Vs.addAssign( g.b.mul( w ) );
			Ws.addAssign( g.a.mul( w ) );
			ws.addAssign( w );

		} );

		v2.divAssign( ws );
		D2.divAssign( ws );
		Vs.divAssign( ws );
		Ws.divAssign( ws );

	} );

	If( uGr.x.lessThanEqual( 0. ), () => {

		Vs.assign( 1. );

	} );

	If( sky.and( uHl.greaterThan( .004 ) ).and( d.z.greaterThan( - .01 ) ), () => {

		const an = float( acos( clamp( dot( d, uKs ), - 1., 1. ) ).mul( 57.29578 ) ).toVar();
		const vl = float( uHl.mul( smoothstep( - .01, .10, d.z ) ).mul( add( .72, mul( .28, fb( vec2( atan( d.y, d.x ), d.z ).mul( vec2( 5., 3. ) ).add( uTm.mul( .0011 ) ) ) ) ) ) ).toVar();
		const E9 = vec3( sunT( 9500. ) ).toVar();
		L.assign( mix( L, E9.mul( add( .030, mul( .10, exp( an.negate().div( 9. ) ) ) ).add( mul( .030, exp( an.negate().div( 38. ) ) ) ) ).add( irr( 4000. ).mul( .20 ) ), vl.mul( .55 ) ) );
		S.mulAssign( sub( 1., mul( .35, vl ) ) );
		const x = vec3( vec3( an ).sub( vec3( 21.55, 21.85, 22.20 ) ) ).toVar();
		const pie = vec3( smoothstep( vec3( - .55 ), vec3( .20 ), x ).mul( exp( max( x, vec3( 0. ) ).negate().div( 1.9 ) ) ) ).toVar();
		const hs = float( asin( clamp( uKs.z, 0., 1. ) ).mul( 57.29578 ) ).toVar(), el = float( asin( clamp( d.z, - 1., 1. ) ).mul( 57.29578 ).sub( hs ) ).toVar();
		const y = vec3( x.sub( vec3( mul( .0027, hs ).mul( hs ) ) ) ).toVar();
		const ps = vec3( smoothstep( vec3( - .35 ), vec3( .25 ), y ).mul( exp( max( y, vec3( 0. ) ).negate().div( 2.1 ) ) ).mul( exp( el.negate().mul( el ).div( 1.1 ) ) ).mul( smoothstep( 58., 38., hs ) ) ).toVar();
		L.addAssign( E9.mul( vl ).mul( pie.mul( .034 ).mul( add( 1., mul( .35, smoothstep( - 6., 18., el ) ) ) ).add( ps.mul( .20 ) ).sub( vec3( .006 ).mul( smoothstep( 20.5, 12., an ) ).mul( step( 3., an ) ) ) ) );

	} );

	If( sky.not(), () => {

		L.mulAssign( mix( 1., .5, uOv ) );

	} );

	const col = vec3( S.mul( T ).add( L ) ).toVar();

	If( true, () => {

		const s0 = float( ds ).toVar();

		If( sky, () => {

			s0.assign( 1.3e5 );

		} );

		const h0 = vec4( hz( d, s0 ) ).toVar();
		col.assign( col.mul( h0.a ).add( h0.rgb.mul( mix( 1., add( .40, mul( 1.0, Vs ) ), mul( .75, step( .001, uGr.x ) ) ) ) ) );

	} );

	If( uGr.x.greaterThan( 0. ), () => {

		const s1 = float( min( ds, 46000. ) ).toVar();

		If( d.z.greaterThan( .01 ), () => {

			s1.assign( min( s1, uCh.z.sub( uO.z ).div( d.z ).add( 1. ) ) );

		} );

		const H = float( sub( 1., exp( max( s1, 0. ).negate().mul( uGr.y ).mul( exp( max( uO.z.sub( 750. ), 0. ).negate().div( 1700. ) ) ) ) ) ).toVar();
		const fg = float( uGr.x.mul( H ).mul( Vs.sub( .62 ) ).mul( add( .030, mul( .30, min( phM( dot( d, uKs ) ), 2.6 ) ) ) ) ).toVar();

		If( fg.greaterThan( 0. ), () => {

			col.addAssign( sunT( 1200. ).mul( fg ) );

		} ).Else( () => {

			col.mulAssign( max( add( 1., fg.mul( 11. ) ), .50 ) );

		} );

	} );

	col.addAssign( sunT( uO.z ).mul( Ws ) );

	If( D1.greaterThan( D2 ), () => {

		col.assign( naloz( col, d, v1, D1, jt ) );
		col.assign( naloz( col, d, v2, D2, jt ) );

	} ).Else( () => {

		col.assign( naloz( col, d, v2, D2, jt ) );
		col.assign( naloz( col, d, v1, D1, jt ) );

	} );

	If( uTe.greaterThan( .005 ).and( uSun.z.greaterThan( .01 ) ), () => {

		const an = float( acos( clamp( dot( d, uSun ).negate(), - 1., 1. ) ).mul( 57.29578 ) ).toVar();
		const x = float( an.sub( 40.4 ).div( 2. ) ).toVar();
		const y = float( sub( 53.4, an ).div( 3.2 ) ).toVar();
		const tc = vec3( max( vec3( 1. ).sub( abs( vec3( x ).mul( vec3( 4. ) ).sub( vec3( 3.2, 2.1, 1.0 ) ) ) ), vec3( 0. ) ).add( mul( .30, max( vec3( 1. ).sub( abs( vec3( y ).mul( vec3( 4. ) ).sub( vec3( 3.2, 2.1, 1.0 ) ) ) ), vec3( 0. ) ) ) ) ).toVar();
		const ds2 = float( ds ).toVar();

		If( sky, () => {

			ds2.assign( 9e4 );

		} );

		col.addAssign( tc.mul( sunT( 1500. ) ).mul( .028 ).mul( uTe ).mul( smoothstep( 400., 5000., ds2 ) ).mul( smoothstep( - .12, .0, d.z.add( .06 ) ) ) );
		col.addAssign( sunT( 1500. ).mul( .006 ).mul( uTe ).mul( smoothstep( 41., 34., an ) ).mul( smoothstep( 400., 5000., ds2 ) ) );

	} );

	col.assign( opad( col, d, ds ) );

	return vec4( clamp( col, vec3( 0. ), vec3( 4000. ) ), 1. );

}, { vUv: 'vec2', px: 'ivec2', fc: 'vec2', return: 'vec4' } );

export const aces = /*@__PURE__*/ Fn( ( [ x_immutable ] ) => {

	const x = vec3( x_immutable ).toVar();
	const a = mat3( .59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777 ).toVar(), b = mat3( 1.60475, - .53108, - .07367, - .10208, 1.10813, - .00605, - .00327, - .07276, 1.07602 ).toVar();
	x.assign( a.mul( x ) );
	x.assign( x.mul( x.add( .0245786 ) ).sub( .000090537 ).div( x.mul( mul( .983729, x ).add( .4329510 ) ).add( .238081 ) ) );

	return clamp( b.mul( x ), 0., 1. );

}, { x: 'vec3', return: 'vec3' } );

export const koniecF = /*@__PURE__*/ Fn( ( [ vUv, fc ] ) => {

	const c = vec3( uX_s( vUv ).rgb ).toVar();
	const b = vec3( uBl_s( vUv ).rgb ).toVar();
	c.assign( mix( c, b, .055 ).mul( uEx ).mul( uEj ) );
	const l = float( dot( c, vec3( .25, .65, .10 ) ) ).toVar();
	c.assign( mix( vec3( l ), c, 1.10 ) );
	const q = vec2( vUv.sub( .5 ) ).toVar();
	c.mulAssign( sub( 1., mul( .30, dot( q, q ) ).mul( 1.6 ) ) );
	c.assign( aces( max( c, 0. ).mul( 1.62 ) ) );
	c.assign( mix( mul( 12.92, c ), mul( 1.055, pow( max( c, 1e-5 ), vec3( 1. / 2.4 ) ) ).sub( .055 ), step( .0031308, c ) ) );
	c.addAssign( ign( fc.add( fract( uTm ).mul( 61. ) ) ).sub( .5 ).div( 255. ) );

	return vec4( c, dot( c, vec3( .299, .587, .114 ) ) );

}, { vUv: 'vec2', fc: 'vec2', return: 'vec4' } );

export const fxaF = /*@__PURE__*/ Fn( ( [ vUv ] ) => {

	const t = vec2( div( 1., uRes ) ).toVar();
	const m = vec4( uFx_s( vUv ) ).toVar();
	const a = float( uFx_s( vUv.add( vec2( - 1., - 1. ).mul( t ) ) ).a ).toVar(), b = float( uFx_s( vUv.add( vec2( 1., - 1. ).mul( t ) ) ).a ).toVar(), c = float( uFx_s( vUv.add( vec2( - 1., 1. ).mul( t ) ) ).a ).toVar(), d = float( uFx_s( vUv.add( t ) ).a ).toVar();
	const mn = float( min( m.a, min( min( a, b ), min( c, d ) ) ) ).toVar(), mx = float( max( m.a, max( max( a, b ), max( c, d ) ) ) ).toVar();

	If( mx.sub( mn ).lessThan( max( .03, mx.mul( .08 ) ) ), () => {

		return vec4( m.rgb, 1. );

	} );

	const r = vec2( a.add( b ).sub( c.add( d ) ).negate(), a.add( c ).sub( b.add( d ) ) ).toVar();
	const q = float( max( a.add( b ).add( c ).add( d ).mul( .03 ), .0078 ) ).toVar(), s = float( div( 1., min( abs( r.x ), abs( r.y ) ).add( q ) ) ).toVar();
	r.assign( clamp( r.mul( s ), - 8., 8. ).mul( t ) );
	const A = vec3( mul( .5, uFx_s( vUv.add( r.mul( 1. / 3. - .5 ) ) ).rgb.add( uFx_s( vUv.add( r.mul( 2. / 3. - .5 ) ) ).rgb ) ) ).toVar(), B = vec3( A.mul( .5 ).add( mul( .25, uFx_s( vUv.sub( r.mul( .5 ) ) ).rgb.add( uFx_s( vUv.add( r.mul( .5 ) ) ).rgb ) ) ) ).toVar();
	const l = float( dot( B, vec3( .299, .587, .114 ) ) ).toVar();

	return vec4( select( l.lessThan( mn ).or( l.greaterThan( mx ) ), A, B ), 1. );

}, { vUv: 'vec2', return: 'vec4' } );
