/* TSL: przeniesione z wersji WebGL 2 */
import { float, Fn, vec2, clamp, ivec2, int, uv, floor, vec3, mul, sub, add, abs, smoothstep, max, min, sin, If, vec4, select, mod, length, sqrt, mix, dot, cos, sign, mat2, struct, fract, log2 } from 'three/tsl';
import { uH_f, uCa_l, hH, hW, uBi_l, uNw_s, uN_s, uN_l, uBi_s, uK_s, uK_l, uD_l, uO, uRg, uZs, hL } from '../dane.js';
import { osM, osH } from './osobliwosci.js';
import { pgM, usQ, usI, usH, usB } from './rzezba.js';
import { rzH } from './rozpad.js';
import { rvH } from './rzeki.js';
import { zbH } from './masy.js';
import { zaL, zaR, zaG } from './zaspy.js';


export const SZ = float( 49152. );
export const WD = float( 245760. );

export const iu = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return vec2( p.x.div( SZ ).add( .5 ), p.y.div( SZ ).add( .5 ).mul( .5 ) );

}, { p: 'vec2', return: 'vec2' } );

export const VO = vec2( 10000., 9000. );

export const cl8 = /*@__PURE__*/ Fn( ( [ c ] ) => {

	return clamp( c, ivec2( 0, 0 ), ivec2( 4095, 8191 ) );

}, { c: 'ivec2', return: 'ivec2' } );

export const bs3 = /*@__PURE__*/ Fn( ( [ c, j, X ] ) => {

	return X.x.mul( uH_f( cl8( c.add( ivec2( int( - 1 ), j ) ) ), 0 ) ).add( X.y.mul( uH_f( cl8( c.add( ivec2( 0, j ) ) ), 0 ) ) ).add( X.z.mul( uH_f( cl8( c.add( ivec2( 1, j ) ) ), 0 ) ) );

}, { c: 'ivec2', j: 'int', X: 'vec3', return: 'float' } );

export const bs = /*@__PURE__*/ Fn( ( [ uv ] ) => {

	const q = vec2( uv.mul( vec2( 4096., 8192. ) ) ).toVar();
	const c = ivec2( floor( q ) ).toVar();
	const f = vec2( q.sub( vec2( c ) ).sub( .5 ) ).toVar();
	const X = vec3( mul( .5, sub( .5, f.x ) ).mul( sub( .5, f.x ) ), sub( .75, f.x.mul( f.x ) ), mul( .5, add( .5, f.x ) ).mul( add( .5, f.x ) ) ).toVar(), Y = vec3( mul( .5, sub( .5, f.y ) ).mul( sub( .5, f.y ) ), sub( .75, f.y.mul( f.y ) ), mul( .5, add( .5, f.y ) ).mul( add( .5, f.y ) ) ).toVar();

	return Y.x.mul( bs3( c, int( - 1 ), X ) ).add( Y.y.mul( bs3( c, 0, X ) ) ).add( Y.z.mul( bs3( c, 1, X ) ) );

}, { uv: 'vec2', return: 'float' } );

export const inn = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const a = vec2( abs( vec2( p.x, p.y.sub( SZ.mul( .5 ) ) ) ) ).toVar();

	return sub( 1., smoothstep( - 1500., - 60., max( a.x.sub( SZ.mul( .5 ) ), a.y.sub( SZ ) ) ) );

}, { p: 'vec2', return: 'float' } );

export const zwQ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return p.x.greaterThan( 4500. ).and( p.x.lessThan( 45500. ) ).and( p.y.greaterThan( 63500. ) ).and( p.y.lessThan( 88000. ) );

}, { p: 'vec2', return: 'bool' } );

export const zwB = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const a = float( max( p.y.sub( 73400. ), 0. ) ).toVar(), t = float( min( a.div( 11000. ), 1. ) ).toVar();
	const x = float( p.x.add( mul( 2300., t ).mul( t ).mul( sub( 3., mul( 2., t ) ) ) ).add( mul( 300., sin( a.div( 1300. ) ) ) ) ).toVar();
	const b = float( max( x.sub( 24000. ), 0. ) ).toVar(), u = float( min( b.div( 12000. ), 1. ) ).toVar(), w = float( min( b.div( 900. ), 1. ) ).toVar();

	return vec2( x.sub( mul( 2., b ) ), p.y.sub( mul( 2., a ) ).sub( mul( 1500., u ).mul( u ).mul( sub( 3., mul( 2., u ) ) ) ).sub( mul( 260., sin( b.div( 1500. ) ) ).mul( w ).mul( w ).mul( sub( 3., mul( 2., w ) ) ) ) );

}, { p: 'vec2', return: 'vec2' } );

export const zwP = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return p.x.greaterThan( 22600. ).and( p.x.lessThan( 36500. ) ).and( p.y.greaterThan( 25000. ) ).and( p.y.lessThan( 63500. ) );

}, { p: 'vec2', return: 'bool' } );

/* miejsce na mapie szczegółowej, z którego bierze się drobna rzeźba: białe wydmy (przesunięcie), kanion (odbicie w x = 24000, z zakrętem), góry; te same wzory w wypiek/przejscia.py */

export const zwi = /*@__PURE__*/ Fn( ( [ o ] ) => {

	If( zwQ( o ), () => {

		return vec4( zwB( o ), 1., 1. );

	} );

	If( zwP( o ), () => {

		If( o.y.greaterThan( 44500. ), () => {

			const n = float( select( o.x.greaterThan( 26900. ), 2., 1. ) ).toVar();

			return vec4( o.x.sub( mul( 4100., n ) ), o.y.add( mul( 900., n ) ), 1., 1. );

		} );

		const d = float( max( o.x.sub( 24000. ), 0. ) ).toVar(), t = float( min( d.div( 10500. ), 1. ) ).toVar();

		return vec4( o.x.sub( mul( 2., d ) ), o.y.add( mul( 5600., t ).mul( t ).mul( sub( 3., mul( 2., t ) ) ) ).add( mul( 520., sin( d.div( 1100. ) ) ) ), select( d.greaterThan( 0. ), - 1., 1. ), 1. );

	} );

	const p = vec2( o.add( vec2( mul( 420., sin( o.y.div( 1900. ) ) ).add( mul( 230., sin( o.y.div( 770. ).add( 1. ) ) ) ), mul( 420., sin( o.x.div( 1700. ).add( 2. ) ) ).add( mul( 230., sin( o.x.div( 810. ) ) ) ) ) ) ).toVar();
	const x = float( mod( p.x.add( 35576. ), 28000. ) ).toVar(), y = float( mod( p.y.add( 54576. ), 195904. ) ).toVar();

	return vec4( min( x, sub( 28000., x ) ).sub( 24400. ), min( y, sub( 195904., y ) ).sub( 24400. ), select( x.lessThan( 14000. ), 1., - 1. ), select( y.lessThan( 97952. ), 1., - 1. ) );

}, { o: 'vec2', return: 'vec4' } );

export const gorA = /*@__PURE__*/ Fn( ( [ p, w, k ] ) => {

	If( zwQ( p ), () => {

		return sub( 1., k ).mul( smoothstep( 4500., 7500., p.x ) ).mul( smoothstep( 45500., 42000., p.x ) ).mul( smoothstep( 88000., 84500., p.y ) ).mul( smoothstep( 63500., 65200., p.y ) ).mul( smoothstep( 1150., 1500., length( zwB( p ).sub( vec2( 15600., 67200. ) ) ) ) );

	} );

	If( zwP( p ), () => {

		If( p.y.greaterThan( 44500. ), () => {

			return sub( 1., k ).mul( smoothstep( 27600., 24800., p.x ) ).mul( smoothstep( 44500., 45800., p.y ) ).mul( smoothstep( 63500., 62200., p.y ) );

		} );

		return sub( 1., k ).mul( uCa_l( p ) );

	} );

	const g = float( smoothstep( - 8000., - 10000., p.x ) ).toVar();

	return mul( .9, sqrt( sub( 1., k.mul( k ) ) ) ).mul( smoothstep( mix( 1300., 930., g ), mix( 1750., 1330., g ), w ) );

}, { p: 'vec2', w: 'float', k: 'float', return: 'float' } );

export const gorH = /*@__PURE__*/ Fn( ( [ p, w, l, k ] ) => {

	const A = float( gorA( p, w, k ) ).toVar();

	If( A.lessThanEqual( 0. ).or( l.greaterThan( 3.6 ) ), () => {

		return 0.;

	} );

	const uv = vec2( iu( zwi( p ).xy ) ).toVar();

	return A.mul( hH( uv, max( l, 1. ) ).sub( hH( uv, 3.6 ) ) );

}, { p: 'vec2', w: 'float', l: 'float', k: 'float', return: 'float' } );

export const hgt = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	const k = float( inn( p ) ).toVar();
	const w = float( 0. ).toVar();
	const dw = float( 0. ).toVar();

	If( k.lessThan( 1. ), () => {

		w.assign( hW( p.div( WD ).add( .5 ), max( l.sub( 3.32 ), 0. ) ) );
		dw.assign( gorH( p, w, l, k ) );

	} );

	If( k.lessThanEqual( 0. ), () => {

		return w.add( dw );

	} );

	const uv = vec2( iu( p ) ).toVar();
	const h = float( 0. ).toVar();

	If( l.lessThan( 1. ), () => {

		h.assign( bs( uv ) );

	} );

	If( l.greaterThan( 0. ), () => {

		h.assign( mix( h, hH( uv, l ), min( l, 1. ) ) );

	} );

	return mix( w, h, k ).add( dw );

}, { p: 'vec2', l: 'float', return: 'float' } );

export const rzO = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = float( mul( 600., sub( 1., uBi_l( p.div( WD ).add( .5 ), 4., 0. ).b ) ) ).toVar();
	const w = float( add( 78., mul( 24., sin( p.x.div( 510. ).add( p.y.div( 390. ) ) ) ) ) ).toVar();

	return smoothstep( w.add( 9. ), w.sub( 9. ), d );

}, { p: 'vec2', return: 'float' } );

export const nG = /*@__PURE__*/ Fn( ( [ c ] ) => {

	const g = vec2( c.rg.mul( 2. ).sub( 1. ) ).toVar();
	g.mulAssign( abs( g ) );

	return g.div( sqrt( max( sub( 1., dot( g, g ) ), .02 ) ) );

}, { c: 'vec4', return: 'vec2' } );

export const nmap = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const k = float( inn( p ) ).toVar();
	const w = vec4( uNw_s( p.div( WD ).add( .5 ) ) ).toVar(), a = vec4( uN_s( iu( p ) ) ).toVar();
	const c = vec4( a ).toVar();

	If( k.lessThan( 1. ), () => {

		const g = vec2( mix( nG( w ), nG( a ), k ) ).toVar();
		const b = float( mix( w.b, a.b, k ) ).toVar(), A = float( gorA( p, hW( p.div( WD ).add( .5 ), 1. ), k ) ).toVar();

		If( A.greaterThan( 0. ), () => {

			const q = vec4( zwi( p ) ).toVar();
			const u = vec2( iu( q.xy ) ).toVar();
			const b1 = vec4( uN_s( u ) ).toVar(), b2 = vec4( uN_l( u, 3.8 ) ).toVar();
			const dg = vec2( nG( b1 ).sub( nG( b2 ) ).mul( q.zw ) ).toVar();

			If( q.z.lessThan( 0. ).and( zwP( p ) ), () => {

				const t = float( min( p.x.sub( 24000. ).div( 10500. ), 1. ) ).toVar();
				dg.x.addAssign( dg.y.mul( mul( 3.2, t ).mul( sub( 1., t ) ).add( mul( .4727, cos( p.x.sub( 24000. ).div( 1100. ) ) ) ) ) );

			} );

			If( zwQ( p ), () => {

				const q0 = vec2( zwB( p ) ).toVar(), qx = vec2( zwB( p.add( vec2( 20., 0. ) ) ).sub( q0 ).div( 20. ) ).toVar(), qy = vec2( zwB( p.add( vec2( 0., 20. ) ) ).sub( q0 ).div( 20. ) ).toVar();
				dg.assign( vec2( dot( dg, qx ), dot( dg, qy ) ) );

			} );

			g.addAssign( A.mul( dg ) );
			b.addAssign( A.mul( b1.b.sub( b2.b ) ) );

		} );

		g.divAssign( sqrt( add( 1., dot( g, g ) ) ) );
		c.assign( vec4( sign( g ).mul( sqrt( abs( g ) ) ).mul( .5 ).add( .5 ), clamp( b, 0., 1. ), 1. ) );

	} );

	return c;

}, { p: 'vec2', return: 'vec4' } );

export const nrmOf = /*@__PURE__*/ Fn( ( [ c ] ) => {

	const g = vec2( c.rg.mul( 2. ).sub( 1. ) ).toVar();
	g.mulAssign( abs( g ) );

	return vec3( g, sqrt( max( sub( 1., dot( g, g ) ), .02 ) ) );

}, { c: 'vec4', return: 'vec3' } );

export const dune = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return mix( uBi_s( p.div( WD ).add( .5 ), 3. ).b, uK_s( iu( p ) ).b, inn( p ) );

}, { p: 'vec2', return: 'float' } );

export const vq = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return length( p.sub( VO ) ).mul( 1e-3 );

}, { p: 'vec2', return: 'float' } );

export const skR = /*@__PURE__*/ Fn( ( [ p, l ] ) => {

	const f = float( clamp( sub( 1., l.add( 1.2 ).mul( .7 ) ), 0., 1. ) ).toVar();
	f.mulAssign( sub( 1., osM( p ) ).mul( sub( 1., mul( .94, pgM( p ) ) ) ) );

	If( f.lessThanEqual( 0. ).or( inn( p ).lessThanEqual( .5 ) ), () => {

		return 0.;

	} );

	const n = vec3( nrmOf( uN_l( iu( p ), 0. ) ) ).toVar();
	const rk = float( smoothstep( .20, .55, length( n.xy ).div( n.z ) ).mul( sub( 1., uK_l( iu( p ), 0. ).b ) ) ).toVar();

	return rk.mul( f ).mul( uD_l( p.div( 43. ), 0., add( 2., max( l.add( 3. ), 0. ) ) ).b.sub( .5 ).mul( 4.5 ).add( uD_l( p.mul( mat2( .8, - .6, .6, .8 ) ).div( 210. ), 0., 1. ).b.sub( .5 ).mul( 13. ) ) );

}, { p: 'vec2', l: 'float', return: 'float' } );

export const Tv = struct( {
	P: 'vec3',
	L: 'float',
	rel: 'vec3',
	Z: 'vec3'
}, 'Tv' );

export const terenV = /*@__PURE__*/ Fn( ( [ aG, aI, fa ] ) => {

	const cell = float( aI.z.div( 64. ) ).toVar();
	const g = vec2( aG.mul( 64. ) ).toVar(), p = vec2( aI.xy.add( g.mul( cell ) ) ).toVar();
	const z0 = float( aI.w ).toVar();
	const d = float( length( vec3( p.sub( uO.xy ), uO.z.sub( hgt( p, 3. ) ) ) ) ).toVar();
	const R = float( aI.z.mul( uRg ) ).toVar();
	const m = float( smoothstep( .62, .95, d.div( R ) ) ).toVar();
	p.subAssign( fract( g.mul( .5 ) ).mul( 2. ).mul( cell ).mul( m ) );
	const l = float( log2( cell.div( 12. ) ).add( m ) ).toVar();
	const z = float( 0 ).toVar();
	z.assign( hgt( p, l ) );
	z.addAssign( skR( p, l ) );

	If( osM( p ).greaterThan( 0. ), () => {

		z.assign( osH( p, z ) );

	} );

	const ud = float( sub( 1., smoothstep( 500., 1100., length( vec3( p.sub( uO.xy ), uO.z.sub( 800. ) ) ) ) ) ).toVar();

	If( ud.greaterThan( 0. ), () => {

		const uq = vec4( usQ( p ) ).toVar();

		If( usI( uq ), () => {

			z.assign( mix( z, usH( p, uq, usB( p, uq ) ), ud ) );

		} );

		z.addAssign( rzH( p ).mul( ud ) );

	} );

	const rv = float( sub( 1., smoothstep( 900., 1500., length( vec3( p.sub( uO.xy ), uO.z.sub( z0 ) ) ) ) ) ).toVar();

	If( rv.greaterThan( 0. ), () => {

		z.assign( mix( z, rvH( p, z ), rv ) );

	} );

	z.assign( zbH( p, z ) );
	const zl = vec3( 0. ).toVar();

	If( uZs.x.greaterThan( 0. ), () => {

		const zd = float( sub( 1., smoothstep( 1100., 1700., d ) ) ).toVar();

		If( zd.greaterThan( 0. ), () => {

			const zm = vec2( zaL( p ).mul( zd ) ).toVar();
			const f0 = float( zaR( p, .5 ) ).toVar(), ze = float( max( cell.mul( .5 ), .6 ) ).toVar();
			zl.assign( vec3( zaG( zm, f0 ), vec2( zaR( p.add( vec2( ze, 0. ) ), .5 ).sub( f0 ), zaR( p.add( vec2( 0., ze ) ), .5 ).sub( f0 ) ).div( ze ).mul( uZs.x ).mul( zm.x ) ) );
			z.addAssign( zl.x );

		} );

	} );

	z.subAssign( fa.mul( cell.mul( 8. ).add( .4 ) ) );
	const e = vec2( p.sub( uO.xy ) ).toVar();
	const r_ = Tv().toVar();
	r_.get( 'P' ).assign( vec3( p, z ) );
	r_.get( 'L' ).assign( length( vec3( e, z.sub( uO.z ) ) ) );
	r_.get( 'rel' ).assign( vec3( e, z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );
	r_.get( 'Z' ).assign( zl );

	return r_;

}, { aG: 'vec2', aI: 'vec4', fa: 'float', return: 'Tv' } );

export const wodaV = /*@__PURE__*/ Fn( ( [ aG, aI ] ) => {

	const p = vec2( aI.xy.add( aG.mul( aI.z ) ) ).toVar();
	const z = float( hL( iu( p ) ) ).toVar();
	const e = vec2( p.sub( uO.xy ) ).toVar();
	const r_ = Tv().toVar();
	r_.get( 'P' ).assign( vec3( p, z ) );
	r_.get( 'L' ).assign( length( vec3( e, z.sub( uO.z ) ) ) );
	r_.get( 'rel' ).assign( vec3( e, z.sub( dot( e, e ).div( 12742000. ) ).sub( uO.z ) ) );

	return r_;

}, { aG: 'vec2', aI: 'vec4', return: 'Tv' } );
